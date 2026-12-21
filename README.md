# SocialDesk

A social media publishing workspace — generate, refine, approve, publish.

## Setup
npm install
npm run dev

## Superadmin connected accounts

Superadmins can view connected social accounts at `/superadmin/social-accounts`. The page is read-only and requests paginated results from `GET /superadmin/social-accounts`; search and platform, organization, user, brand, status, page, and page-size state are kept in the URL. The route uses the frontend superadmin guard, while API authorization is enforced by the backend.
