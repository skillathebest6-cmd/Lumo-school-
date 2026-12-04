# LUMO SCHOOL — Communication

## Annonces
- School administrators and general secretaries publish school-wide, staff, family, or student announcements.
- Teachers publish announcements only to classes assigned to them.
- Class announcements are visible only to active members of the targeted class, assigned teachers, and parents linked to a student in that class.
- Published announcements are displayed in the student, parent, and teacher workspaces.

## Meetings and calls
- Authorized school leadership and teachers can schedule meetings.
- Audience scopes: whole school, staff, or one class.
- Active members see only meetings matching their school role and class/parent-child relationship.
- Audio/video calls use browser WebRTC and private Supabase Realtime broadcast channels for signaling.
- Microphone and camera permission are required. The current implementation uses a public STUN server and does not yet include a TURN relay; some restrictive networks may therefore prevent peer-to-peer connection.
- Calls are currently peer-to-peer mesh and intended for small meetings. A managed SFU/TURN service should be added before large-scale conferences or guaranteed connectivity.

## Security
- Meeting records are protected by Supabase Row Level Security.
- Realtime signaling is restricted to authenticated active members who are allowed to see the meeting.
- Class-scoped announcements and meetings are filtered by teacher assignment, student class, and parent-child links.
