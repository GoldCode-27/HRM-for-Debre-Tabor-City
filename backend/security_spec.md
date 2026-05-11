# Security Specification - Debre Tabor HRM

## 1. Data Invariants
- An Attendance record cannot exist without a valid User ID.
- A Payroll record can only be created/updated by HR or Admin.
- A user can only see their own Attendance and Payroll records unless they are HR/Admin.
- Grievances marked as anonymous MUST have `userId` as null.
- Face descriptors are sensitive and should only be readable by the owner (to verify) and HR/Admin (to enroll/validate).

## 2. The "Dirty Dozen" Payloads (Deny Cases)
1. **Identity Spoofing**: User A trying to create an Attendance record for User B.
2. **Role Escalation**: Regular employee trying to update their own role to 'ADMIN'.
3. **Privilege Leak**: Employee trying to read all Payroll records of the city.
4. **Anonymous De-anonymization**: Non-admin trying to fetch a grievance with a hidden `userId`.
5. **State Shortcut**: Employee trying to mark their own Payroll as 'PAID'.
6. **Geofencing Bypass**: Submitting attendance with GPS coordinates outside Debre Tabor (logic is client-side, but rules should restrict who can write).
7. **Document Poisoning**: Uploading metadata for a document that doesn't belong to the user.
8. **Face Data Theft**: One employee reading another's face descriptor.
9. **Creation Spam**: Creating thousands of grievances in a loop (rate limiting/size checks).
10. **Device Hijacking**: Submitting attendance from a deviceId not registered to the user.
11. **Administrative Overreach**: HR trying to delete Admin user profiles (if restricted).
12. **Future Dating**: Setting check-in time in the future.

## 3. Test Runner (Draft Plan)
- Test `create` in `attendance` with `request.auth.uid !== resource.data.userId`.
- Test `update` in `users` with `role` in `request.resource.data.diff(resource.data).affectedKeys()`.
- Test `read` in `payroll` for non-owner, non-HR.
- Test `create` in `grievances` where `isAnonymous == true` and `userId != null`.
