# Music Masters Backend - Industry Structure Notes

This document explains the backend restructuring work done to move the codebase toward a cleaner, industry-style architecture.

## Refactor Goal

The backend was reorganized so each business area owns its own routes, controllers, services, and validators. Shared infrastructure was moved into one common layer.

This makes the project easier to scale because admin, teacher, student, and auth code can grow independently without mixing domain logic in top-level folders.

## Final Backend Structure

```text
Backend/src
  app.js
  server.js
  common
    adapters
    config
    lib
    middleware
    repositories
    utils
  modules
    index.js
    admin
      controllers
      routes
      services
      validators
      index.js
    auth
      controllers
      routes
      services
      validators
      index.js
    student
      controllers
      routes
      services
      validators
      index.js
    teacher
      controllers
      routes
      services
      validators
      index.js
```

## Module Responsibilities

### Admin Module

Path: `src/modules/admin`

Owns admin-facing backend features:

- Dashboard data
- Campus CRUD
- Staff and teacher allocation
- Subscription plans and purchase flow
- Billing summary
- Approval actions

Main files:

- `controllers/adminController.js`
- `routes/adminRoutes.js`
- `services/adminService.js`
- `validators/adminSchemas.js`
- `index.js`

### Teacher Module

Path: `src/modules/teacher`

Owns teacher-facing backend features:

- Teacher dashboard
- Teacher profile and profile photo
- Classroom management
- Attendance
- Announcements
- Exams
- Rubrics
- Notifications
- Reports and report export

Main files:

- `controllers/teacherController.js`
- `routes/teacherRoutes.js`
- `services/teacherService.js`
- `validators/teacherSchemas.js`
- `index.js`

### Student Module

Path: `src/modules/student`

Already existed as a feature module and was updated to use the new shared `common` imports.

Owns student-facing backend features:

- Student dashboard
- Student profile
- Written exam flow
- Practical exam flow
- Attempts
- Certificates

Main files:

- `controllers/studentController.js`
- `routes/studentRoutes.js`
- `services/studentService.js`
- `validators/studentSchemas.js`
- `index.js`

### Auth Module

Path: `src/modules/auth`

Owns authentication features:

- Login
- Refresh token
- Logout
- Current user profile

Main files:

- `controllers/authController.js`
- `routes/authRoutes.js`
- `services/authService.js`
- `validators/authSchemas.js`
- `index.js`

## Common Layer

Path: `src/common`

The common layer contains shared code used across modules.

```text
common/adapters      External provider wrappers like email, SMS, PDF, storage
common/config        Env config, logger, Swagger setup
common/lib           Shared library clients like Prisma
common/middleware    Auth, role checks, validation, error handling
common/repositories  Shared Prisma data access helpers
common/utils         Shared helpers, errors, JWT, scoring, billing rules
```

Rule: if a file belongs to one business domain, keep it inside that module. If it is reused across multiple domains, keep it in `common`.

## API Routing

Main router file:

```text
src/modules/index.js
```

Registered route groups:

```text
/api/v1/auth     -> auth module
/api/v1/student  -> student module
/api/v1/teacher  -> teacher module
/api/v1/admin    -> admin module
```

The legacy admin mount was preserved:

```text
/api -> admin module
```

This was kept because some current frontend admin pages still call URLs like:

```text
http://localhost:4000/api/staff/all
http://localhost:4000/api/campus/all
```

## Files Moved

Moved domain-specific code:

```text
src/controllers/adminController.js   -> src/modules/admin/controllers/adminController.js
src/routes/adminRoutes.js            -> src/modules/admin/routes/adminRoutes.js
src/services/adminService.js         -> src/modules/admin/services/adminService.js
src/validators/adminSchemas.js       -> src/modules/admin/validators/adminSchemas.js

src/controllers/teacherController.js -> src/modules/teacher/controllers/teacherController.js
src/routes/teacherRoutes.js          -> src/modules/teacher/routes/teacherRoutes.js
src/services/teacherService.js       -> src/modules/teacher/services/teacherService.js
src/validators/teacherSchemas.js     -> src/modules/teacher/validators/teacherSchemas.js

src/controllers/authController.js    -> src/modules/auth/controllers/authController.js
src/routes/authRoutes.js             -> src/modules/auth/routes/authRoutes.js
src/services/authService.js          -> src/modules/auth/services/authService.js
src/validators/authSchemas.js        -> src/modules/auth/validators/authSchemas.js
```

Moved shared code:

```text
src/adapters      -> src/common/adapters
src/config        -> src/common/config
src/lib           -> src/common/lib
src/middleware    -> src/common/middleware
src/repositories  -> src/common/repositories
src/utils         -> src/common/utils
```

## Import Rules Going Forward

Inside a module, use local imports for same-module code:

```js
import { teacherRouter } from "./routes/teacherRoutes.js";
import { getDashboardData } from "../services/teacherService.js";
```

Use `common` imports only for shared infrastructure:

```js
import { asyncHandler } from "../../../common/utils/asyncHandler.js";
import { validateBody } from "../../../common/middleware/validate.js";
import { prisma } from "../../../common/lib/prisma.js";
```

Do not recreate old top-level folders like:

```text
src/routes
src/controllers
src/services
src/validators
src/utils
src/middleware
src/lib
```

## App Entry Points

Main Express app:

```text
src/app.js
```

Server startup:

```text
src/server.js
```

The app now imports shared infrastructure from `src/common` and route modules from `src/modules`.

## Scripts Updated

The static demo-data import scripts were removed after the data was synced into the database. The remaining Prisma seed command now verifies the configured database connection and prints current model counts.

```text
prisma/seed.js
```

Example new import:

```js
import { prisma } from "../src/common/lib/prisma.js";
import { hashValue } from "../src/common/utils/hash.js";
```

## Swagger Update

Swagger source scanning was updated from old routes:

```text
./src/routes/*.js
```

to module routes:

```text
./src/modules/**/*.js
```

File:

```text
src/common/config/swagger.js
```

## Verification Completed

Tests were run after the refactor:

```bash
npm test
```

Result:

```text
3 test files passed
11 tests passed
```

App import smoke check was also run:

```bash
node -e "import('./src/app.js').then(() => console.log('app import ok'))"
```

Result:

```text
app import ok
```

JavaScript syntax check was also completed across backend JS files using `node --check`.

## Development Guidelines

When adding a new backend feature:

1. Put feature-specific files inside its module.
2. Add routes in that module's `routes` folder.
3. Keep HTTP-only logic in controllers.
4. Keep business rules in services.
5. Keep request validation in validators.
6. Keep reusable helpers in `common`.
7. Export module public API from its `index.js`.
8. Register new route groups only through `src/modules/index.js`.

## Recommended Next Cleanup

Some frontend admin pages still call legacy `/api/*` endpoints. Later, those calls should be migrated to `/api/v1/admin/*`. After frontend migration, the temporary legacy mount can be removed from `src/app.js`.





## approved by Amanpreet, Rishav, Dipanshu Sir, Sashikant Sir and Rohit sir
