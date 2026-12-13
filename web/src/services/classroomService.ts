import { ClassModel, AssignmentModel, Question, UserProfile } from '../types';
import { storage } from './storage';
import { supabaseService } from './supabase';

async function readJsonSafe<T = any>(res: Response): Promise<T | null> {
  if (!res.ok) return null;
  const ct = res.headers.get('content-type') || '';
  if (!ct.toLowerCase().includes('application/json')) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export class ClassroomService {
  /**
   * Sync any locally cached classes to the shared backend/dev server.
   * This ensures classes created in one browser profile (e.g. Safari Private)
   * are immediately registered with the server on load.
   */
  static async syncLocalToRemote(): Promise<void> {
    const localClasses = storage.getClasses();
    for (const cls of localClasses) {
      try {
        await fetch('/api/classroom/classes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cls),
        });
      } catch {
        // Dev server API not available (e.g., offline or pure static build)
      }
    }

    const localAssignments = storage.getAssignments();
    for (const asg of localAssignments) {
      try {
        await fetch('/api/classroom/assignments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(asg),
        });
      } catch {
        // Dev server API not available
      }
    }
  }

  /**
   * Fetch all classes across server, Supabase, and local storage, merging them safely.
   */
  static async getClasses(profile: UserProfile): Promise<ClassModel[]> {
    const localList = storage.getClasses();
    const mergedMap = new Map<string, ClassModel>();

    // 1. Seed with local classes
    localList.forEach((c) => mergedMap.set(c.classId, c));

    // 2. Fetch from shared dev server API (localhost multi-window sync)
    try {
      const res = await fetch('/api/classroom/classes');
      const remoteClasses = await readJsonSafe<ClassModel[]>(res);
      if (Array.isArray(remoteClasses)) {
        remoteClasses.forEach((rc) => {
          const id = rc.classId || (rc as any).id;
          const existing = mergedMap.get(id);
          if (existing) {
            const mergedStudentIds = Array.from(
              new Set([...(existing.studentIds || []), ...(rc.studentIds || [])])
            );
            const mergedStudentNames = {
              ...(existing.studentNames || {}),
              ...(rc.studentNames || {}),
            };
            mergedMap.set(id, {
              ...existing,
              ...rc,
              studentIds: mergedStudentIds,
              studentNames: mergedStudentNames,
            });
          } else {
            mergedMap.set(id, rc);
          }
        });
      }
    } catch {
      // Dev API not reachable
    }

    // 3. Fetch from Supabase cloud database if available
    try {
      const client = supabaseService.getClient();
      if (client) {
        const { data: supaClasses, error: supaErr } = await client.from('classes').select('*');
        if (supaErr) {
          console.warn('[ClassroomService] Supabase getClasses error:', supaErr.message);
        }
        if (!supaErr && Array.isArray(supaClasses) && supaClasses.length > 0) {
          const classIds = supaClasses.map((sc) => sc.id);
          // Batched single query for all class members across all classes (eliminates N+1 queries)
          const { data: allMembers } = await client
            .from('class_members')
            .select('*')
            .in('class_id', classIds);

          const membersByClass = new Map<string, any[]>();
          if (allMembers && Array.isArray(allMembers)) {
            for (const m of allMembers) {
              const cId = String(m.class_id || '');
              const list = membersByClass.get(cId) || [];
              list.push(m);
              membersByClass.set(cId, list);
            }
          }

          for (const sc of supaClasses) {
            const id = sc.id;
            const existing: ClassModel = mergedMap.get(id) || {
              classId: id,
              name: sc.name,
              teacherId: sc.teacher_id,
              teacherName: sc.teacher_name || '',
              joinCode: sc.join_code,
              studentIds: [],
              studentNames: {},
              createdAt: new Date(sc.created_at).getTime(),
            };

            const members = membersByClass.get(id) || [];
            if (!existing.studentIds) existing.studentIds = [];
            if (!existing.studentNames) existing.studentNames = {};
            members.forEach((m: any) => {
              const sId = String(m.student_id || '');
              if (sId && !existing.studentIds.includes(sId)) {
                existing.studentIds.push(sId);
              }
              if (sId && m.student_name) {
                existing.studentNames[sId] = String(m.student_name);
              }
            });
            mergedMap.set(id, existing);
          }
        }
      }
    } catch {
      // Supabase not reachable
    }

    const mergedList = Array.from(mergedMap.values());

    // Scope cached classes strictly to visible classes for the current profile
    const isTeacher = profile.role === 'TEACHER';
    const visibleClasses = isTeacher
      ? mergedList.filter((c) => c.teacherId === profile.uid)
      : mergedList.filter((c) => c.studentIds?.includes(profile.uid));

    storage.saveClasses(visibleClasses);
    return visibleClasses;
  }

  /**
   * Create a new classroom and persist across local, dev server, and Supabase.
   */
  static async createClass(name: string, teacherId: string, teacherName: string): Promise<ClassModel> {
    const newClass = storage.createClass(name, teacherId, teacherName);

    // Sync to shared dev server API
    try {
      await fetch('/api/classroom/classes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newClass),
      });
    } catch {
      // Dev API not reachable
    }

    // Sync to Supabase
    try {
      const client = supabaseService.getClient();
      if (client) {
        const { error } = await client.from('classes').insert({
          id: newClass.classId,
          name: newClass.name,
          teacher_id: teacherId,
          teacher_name: teacherName,
          join_code: newClass.joinCode,
        });
        if (error) {
          console.warn('[ClassroomService] Could not sync created class to Supabase:', error.message);
        }
      }
    } catch (err) {
      console.warn('Non-fatal: could not sync class to Supabase:', err);
    }

    return newClass;
  }

  /**
   * Student joins a class by 6-character code.
   * Checks local storage, shared dev server API, and Supabase database.
   */
  static async joinClass(
    joinCode: string,
    studentId: string,
    studentName: string
  ): Promise<{ success: boolean; message: string; targetClass?: ClassModel }> {
    if (!joinCode || !joinCode.trim()) {
      return { success: false, message: 'Please provide a valid 6-character join code.' };
    }
    const cleanCode = joinCode.trim().toUpperCase();

    // 1. Try local storage first
    const localRes = storage.joinClass(cleanCode, studentId, studentName);
    if (localRes.success) {
      const target = storage.getClasses().find((c) => c.joinCode?.toUpperCase() === cleanCode);
      // Sync local join to server
      if (target) {
        try {
          await fetch('/api/classroom/classes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(target),
          });
        } catch {}
      }
      return { success: true, message: localRes.message, targetClass: target };
    }

    // 2. Try shared dev server API (cross-window/cross-session on localhost)
    try {
      const res = await fetch('/api/classroom/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ joinCode: cleanCode, studentId, studentName }),
      });
      const data = await readJsonSafe<any>(res);
      if (data) {
        if (data.success && data.class) {
          const classes = storage.getClasses();
          const existingIdx = classes.findIndex((c) => c.classId === data.class.classId);
          if (existingIdx >= 0) {
            classes[existingIdx] = data.class;
          } else {
            classes.unshift(data.class);
          }
          storage.saveClasses(classes);
          return { success: true, message: data.message, targetClass: data.class };
        } else if (data.message && data.message !== 'Class not found. Please verify the code with your instructor.') {
          return { success: false, message: data.message };
        }
      }
    } catch {
      // Dev API not reachable
    }

    // 3. Try Supabase cloud database (prefer scoped SECURITY DEFINER RPC)
    try {
      const client = supabaseService.getClient();
      if (client) {
        const { data: rpcRes, error: rpcErr } = await client.rpc('join_class_by_code', {
          p_join_code: cleanCode,
          p_student_name: studentName,
        });

        if (!rpcErr && rpcRes && typeof rpcRes === 'object') {
          if (!rpcRes.success) {
            if (rpcRes.message && !String(rpcRes.message).includes('Class not found')) {
              return { success: false, message: rpcRes.message };
            }
          } else if (rpcRes.class) {
            const c = rpcRes.class;
            const classes = storage.getClasses();
            const existingIdx = classes.findIndex((item) => item.classId === c.classId);
            const prevIds = existingIdx >= 0 ? classes[existingIdx].studentIds || [] : [];
            const prevNames = existingIdx >= 0 ? classes[existingIdx].studentNames || {} : {};
            const enrolledClass: ClassModel = {
              classId: c.classId,
              name: c.name,
              teacherId: c.teacherId,
              teacherName: c.teacherName || '',
              joinCode: c.joinCode,
              studentIds: Array.from(new Set([...prevIds, studentId])),
              studentNames: { ...prevNames, [studentId]: studentName },
              createdAt: Number(c.createdAt) || Date.now(),
            };
            if (existingIdx >= 0) {
              classes[existingIdx] = enrolledClass;
            } else {
              classes.unshift(enrolledClass);
            }
            storage.saveClasses(classes);
            return {
              success: true,
              message: rpcRes.message || `Successfully enrolled in ${enrolledClass.name}!`,
              targetClass: enrolledClass,
            };
          }
        }

        // Legacy fallback when RPC is not yet deployed
        const { data: supaClass, error: findError } = await client
          .from('classes')
          .select('*')
          .eq('join_code', cleanCode)
          .maybeSingle();

        if (supaClass && !findError) {
          if (supaClass.teacher_id === studentId) {
            return { success: false, message: 'You are the instructor of this class.' };
          }

          const { error: upsertErr } = await client.from('class_members').upsert(
            {
              class_id: supaClass.id,
              student_id: studentId,
              student_name: studentName,
            },
            { onConflict: 'class_id,student_id' }
          );
          if (upsertErr) {
            console.warn('[ClassroomService] class_members upsert error:', upsertErr.message);
          }

          const classes = storage.getClasses();
          const existingIdx = classes.findIndex((c) => c.classId === supaClass.id);
          const prevIds = existingIdx >= 0 ? classes[existingIdx].studentIds || [] : [];
          const prevNames = existingIdx >= 0 ? classes[existingIdx].studentNames || {} : {};
          const enrolledClass: ClassModel = {
            classId: supaClass.id,
            name: supaClass.name,
            teacherId: supaClass.teacher_id,
            teacherName: supaClass.teacher_name || '',
            joinCode: supaClass.join_code,
            studentIds: Array.from(new Set([...prevIds, studentId])),
            studentNames: { ...prevNames, [studentId]: studentName },
            createdAt: new Date(supaClass.created_at).getTime(),
          };

          if (existingIdx >= 0) {
            classes[existingIdx] = enrolledClass;
          } else {
            classes.unshift(enrolledClass);
          }
          storage.saveClasses(classes);

          return {
            success: true,
            message: `Successfully enrolled in ${supaClass.name}!`,
            targetClass: enrolledClass,
          };
        }
      }
    } catch (err) {
      console.warn('Supabase join query error:', err);
    }

    return {
      success: false,
      message: 'Class not found. Please verify the code with your instructor.',
    };
  }

  /**
   * Delete class across local and remote.
   */
  static async deleteClass(classId: string): Promise<void> {
    storage.deleteClass(classId);

    try {
      await fetch('/api/classroom/delete-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId }),
      });
    } catch {}

    try {
      const client = supabaseService.getClient();
      if (client) {
        await client.from('classes').delete().eq('id', classId);
      }
    } catch {}
  }

  /**
   * Leave class across local and remote.
   */
  static async leaveClass(classId: string, studentId: string): Promise<{ success: boolean; message: string }> {
    const res = storage.leaveClass(classId, studentId);

    try {
      await fetch('/api/classroom/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId, studentId }),
      });
    } catch {}

    try {
      const client = supabaseService.getClient();
      if (client) {
        await client
          .from('class_members')
          .delete()
          .eq('class_id', classId)
          .eq('student_id', studentId);
      }
    } catch {}

    return res;
  }

  /**
   * Fetch all assignments across Supabase, dev server, and local storage.
   */
  static async getAssignments(profile: UserProfile): Promise<AssignmentModel[]> {
    const localList = storage.getAssignments();
    const mergedMap = new Map<string, AssignmentModel>();

    localList.forEach((a) => mergedMap.set(a.assignmentId, a));

    try {
      const res = await fetch('/api/classroom/assignments');
      const remoteAsgs = await readJsonSafe<AssignmentModel[]>(res);
      if (Array.isArray(remoteAsgs)) {
        remoteAsgs.forEach((ra) => {
          const id = ra.assignmentId || (ra as any).id;
          const existing = mergedMap.get(id);
          if (existing) {
            const mergedSubmissions = {
              ...(existing.studentSubmissions || {}),
              ...(ra.studentSubmissions || {}),
            };
            mergedMap.set(id, { ...existing, ...ra, studentSubmissions: mergedSubmissions });
          } else {
            mergedMap.set(id, ra);
          }
        });
      }
    } catch {}

    // Fetch authoritative assignments from Supabase public.assignments
    try {
      const client = supabaseService.getClient();
      if (client) {
        const { data: supaAsgs, error } = await client
          .from('assignments')
          .select('*')
          .order('assigned_at', { ascending: false });

        if (!error && Array.isArray(supaAsgs)) {
          supaAsgs.forEach((sa: any) => {
            const id = String(sa.id || '');
            if (!id) return;
            const mapped: AssignmentModel = {
              assignmentId: id,
              classId: String(sa.class_id || ''),
              className: sa.class_name || 'General Class',
              testTitle: sa.test_title || '',
              assignedBy: String(sa.assigned_by || ''),
              assignedByName: sa.assigned_by_name || '',
              dueDate: sa.due_date ? new Date(sa.due_date).getTime() : null,
              assignedAt: sa.assigned_at ? new Date(sa.assigned_at).getTime() : Date.now(),
              questions: Array.isArray(sa.questions) ? sa.questions : [],
              studentSubmissions: sa.student_submissions || {},
            };
            const existing = mergedMap.get(id);
            if (existing) {
              mergedMap.set(id, {
                ...existing,
                ...mapped,
                studentSubmissions: {
                  ...(existing.studentSubmissions || {}),
                  ...(mapped.studentSubmissions || {}),
                },
              });
            } else {
              mergedMap.set(id, mapped);
            }
          });
        }
      }
    } catch (err) {
      console.warn('[ClassroomService] Supabase getAssignments fallback:', err);
    }

    const mergedList = Array.from(mergedMap.values());
    const isTeacher = profile.role === 'TEACHER';
    const classes = storage.getClasses();
    const enrolledClassIds = new Set(
      classes.filter((c) => c.studentIds?.includes(profile.uid)).map((c) => c.classId)
    );

    const visibleAssignments = isTeacher
      ? mergedList.filter(
          (a) =>
            a.assignedBy === profile.uid ||
            classes.some((c) => c.classId === a.classId && c.teacherId === profile.uid)
        )
      : mergedList.filter((a) => enrolledClassIds.has(a.classId));

    storage.saveAssignments(visibleAssignments);
    return visibleAssignments;
  }

  /**
   * Create an assignment and sync to Supabase and dev server.
   */
  static async createAssignment(
    classId: string,
    testTitle: string,
    questions: Question[],
    dueDate: number | null,
    teacherId: string,
    teacherName: string
  ): Promise<AssignmentModel> {
    const asg = storage.createAssignment(classId, testTitle, questions, dueDate, teacherId, teacherName);

    try {
      await fetch('/api/classroom/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(asg),
      });
    } catch {}

    try {
      const client = supabaseService.getClient();
      if (client) {
        const { error } = await client.from('assignments').insert({
          id: asg.assignmentId,
          class_id: asg.classId,
          class_name: asg.className,
          test_title: asg.testTitle,
          assigned_by: asg.assignedBy,
          assigned_by_name: asg.assignedByName,
          due_date: asg.dueDate ? new Date(asg.dueDate).toISOString() : null,
          questions: asg.questions,
          student_submissions: asg.studentSubmissions || {},
        });
        if (error) {
          console.warn('[ClassroomService] Supabase createAssignment error:', error.message);
        }
      }
    } catch (err) {
      console.warn('[ClassroomService] Supabase createAssignment fallback:', err);
    }

    return asg;
  }

  /**
   * Delete an assignment.
   */
  static async deleteAssignment(assignmentId: string): Promise<void> {
    storage.deleteAssignment(assignmentId);

    try {
      await fetch('/api/classroom/delete-assignment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId }),
      });
    } catch {}

    try {
      const client = supabaseService.getClient();
      if (client) {
        const { error } = await client.from('assignments').delete().eq('id', assignmentId);
        if (error) {
          console.warn('[ClassroomService] Supabase deleteAssignment error:', error.message);
        }
      }
    } catch {}
  }

  /**
   * Submit an assignment test score via scoped Supabase RPC and dev server fallback.
   */
  static async submitAssignment(
    assignmentId: string,
    studentId: string,
    score: number,
    total: number,
    studentName?: string
  ): Promise<void> {
    storage.submitAssignment(assignmentId, studentId, score, total, studentName);

    try {
      await fetch('/api/classroom/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignmentId, studentId, score, total, studentName }),
      });
    } catch {}

    try {
      const client = supabaseService.getClient();
      if (client) {
        const { error } = await client.rpc('submit_classroom_assignment', {
          p_assignment_id: assignmentId,
          p_score: score,
          p_total: total,
          p_student_name: studentName || '',
        });
        if (error) {
          console.warn('[ClassroomService] Supabase submitAssignment RPC error:', error.message);
        }
      }
    } catch (err) {
      console.warn('[ClassroomService] Supabase submitAssignment fallback:', err);
    }
  }
}
