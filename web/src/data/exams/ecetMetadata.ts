export interface EcetBranchMeta {
  code:
    | 'cse'
    | 'ece'
    | 'eee'
    | 'mech'
    | 'civil'
    | 'age'
    | 'bsc'
    | 'bsm'
    | 'cer'
    | 'che'
    | 'eie'
    | 'met'
    | 'min'
    | 'phm';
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
  { code: 'age', label: 'AGE', name: 'Agricultural Engineering', subjectId: 'agricultural_engineering' },
  { code: 'cer', label: 'CER', name: 'Ceramic Technology', subjectId: 'ceramic_technology' },
  { code: 'che', label: 'CHE', name: 'Chemical Engineering', subjectId: 'chemical_engineering' },
  { code: 'eie', label: 'EIE', name: 'Electronics & Instrumentation Engineering', subjectId: 'electronics_instrumentation' },
  { code: 'met', label: 'MET', name: 'Metallurgical Engineering', subjectId: 'metallurgical_engineering' },
  { code: 'min', label: 'MIN', name: 'Mining Engineering', subjectId: 'mining_engineering' },
  { code: 'bsc', label: 'BSC', name: 'B.Sc. Mathematics (AP)', subjectId: 'mathematics' },
  { code: 'bsm', label: 'BSM', name: 'B.Sc. Mathematics (TG)', subjectId: 'mathematics' },
  { code: 'phm', label: 'PHM', name: 'Pharmacy', subjectId: 'pharmaceutics' },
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
