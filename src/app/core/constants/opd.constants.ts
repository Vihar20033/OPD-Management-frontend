import { VisitType } from '../models/enums/visit-type.enum';
import { Priority } from '../models/enums/priority.enum';

export const VISIT_TYPE_OPTIONS = [
    { label: 'Walk-in', value: VisitType.WALK_IN },
    { label: 'Appointment', value: VisitType.APPOINTMENT },
    { label: 'Emergency', value: VisitType.EMERGENCY },
];

export const PRIORITY_OPTIONS = [
    { label: 'Normal', value: Priority.NORMAL },
    { label: 'High', value: Priority.HIGH },
    { label: 'Urgent', value: Priority.URGENT },
];
