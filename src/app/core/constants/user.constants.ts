import { UserRole } from '../models/enums/user-role.enum';
import { UserStatus } from '../models/enums/user-status.enum';

export const USER_ROLE_OPTIONS = [
    { label: 'Admin', value: UserRole.ADMIN },
    { label: 'Doctor', value: UserRole.DOCTOR },
    { label: 'Receptionist', value: UserRole.RECEPTIONIST },
    { label: 'Patient', value: UserRole.PATIENT },
];

export const USER_STATUS_OPTIONS = [
    { label: 'Active', value: UserStatus.ACTIVE },
    { label: 'Inactive', value: UserStatus.INACTIVE },
];
