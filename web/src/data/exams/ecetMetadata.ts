export interface EcetBranchMeta {
  code: 'cse' | 'ece' | 'eee' | 'mech' | 'civil';
  label: string;
  name: string;
  subjectId: string;
}

export const ECET_BRANCHES: EcetBranchMeta[] = [
  { code: 'cse', label: 'CSE', name: 'Computer Science & Engineering', subjectId: 'computer_science' },
  { code: 'ece', label: 'ECE', name: 'Electronics & Communication Engineering', subjectId: 'electronics_communication' },
  { code: 'eee', label: 'EEE', name: 'Electrical & Electronics Engineering', subjectId: 'electrical_engineering' },
  { code: 'mech', label: 'MECH', name: 'Mechanical Engineering', subjectId: 'mechanical_engineering' },
  { code: 'civil', label: 'CIVIL', name: 'Civil Engineering', subjectId: 'civil_engineering' },
];

export interface StateEntranceExamMeta {
  id: 'ap-ecet' | 'tg-ecet' | 'ap-eapcet' | 'tg-eapcet';
  name: string;
  tier: string;
  defaultTotalQuestions: number;
}

export const STATE_ENTRANCE_EXAM_META: Record<
  'ap-ecet' | 'tg-ecet' | 'ap-eapcet' | 'tg-eapcet',
  StateEntranceExamMeta
> = {
  'ap-ecet': {
    id: 'ap-ecet',
    name: 'AP ECET',
    tier: 'Single Stage',
    defaultTotalQuestions: 200,
  },
  'tg-ecet': {
    id: 'tg-ecet',
    name: 'TG ECET',
    tier: 'Single Stage',
    defaultTotalQuestions: 200,
  },
  'ap-eapcet': {
    id: 'ap-eapcet',
    name: 'AP EAPCET',
    tier: 'Engineering (MPC)',
    defaultTotalQuestions: 160,
  },
  'tg-eapcet': {
    id: 'tg-eapcet',
    name: 'TG EAPCET',
    tier: 'Engineering (MPC)',
    defaultTotalQuestions: 160,
  },
};
