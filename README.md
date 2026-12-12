# Hospital Frontdesk Management System (Java Swing)

## Features
- **Two Separate Login Portals**:
  - **Patient Portal**: Register/login, view available doctors & slots, book/cancel appointments, view own appointment status and doctor notes.
  - **Doctor Portal**: Login, view assigned patient queue/appointments, filter by status, update appointment status (`SCHEDULED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`), and record clinical notes/prescriptions.
- **Persistent Storage**: Automatically saves users and appointments to `data/users.txt` and `data/appointments.txt` (with pre-seeded demo accounts).

## Demo Credentials
- **Doctors**:
  - Username: `dr.smith` | Password: `password123` (Dr. Elena Smith — Cardiology)
  - Username: `dr.patel` | Password: `password123` (Dr. Raj Patel — General Medicine)
- **Patients**:
  - Username: `alice` | Password: `password123` (Alice Johnson)
  - Username: `bob` | Password: `password123` (Bob Williams)
  - *(New patients can also register directly from the Patient login screen.)*

## Build & Run (Java 11+)
```bash
javac -d out src/hospital/*.java
java -cp out hospital.Main
```
