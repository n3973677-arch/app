# Test Credentials - El Lugar

## Admin Account
- **Email**: makelnay@ellugar.io
- **Password**: lagrokdejuan
- **Role**: admin

## Test Invitation Code
To create a new invitation (admin only):
```bash
curl -X POST http://localhost:8001/api/auth/create-invitation \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin_token>" \
  -d '{"max_uses": 5, "notes": "Test invitation"}'
```

## Notes
- Invitations expire after 24 hours
- Admin can create both codes and links
- Regular users have limited access
