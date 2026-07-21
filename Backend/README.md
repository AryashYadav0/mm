# Music Masters Backend

## Stack
- Node.js + Express
- Prisma ORM
- PostgreSQL
- JWT access + refresh-token auth

## Run
1. Copy `.env.example` to `.env` and set your database/secrets.
2. Ensure PostgreSQL is running and `DATABASE_URL` is reachable.
3. Install deps. This also generates Prisma Client from the local project dependency:
```bash
npm install
```
4. For a new database, apply migrations and verify the DB connection:
```bash
npm run db:setup
```
For an existing database that is already migrated, you can just verify:
```bash
npm run prisma:seed
```
5. Start API:
```bash
npm run dev
```

Global Prisma is not required. Use the npm scripts in this package, for example `npm run prisma:generate`, `npm run prisma:deploy`, and `npm run prisma:status`.

## API Docs
- Swagger UI: `http://localhost:4000/api-docs`
- OpenAPI JSON: `http://localhost:4000/openapi.json`
- Health: `http://localhost:4000/health`

## Layers
- `src/modules` -> feature modules grouped by domain (`admin`, `auth`, `student`, `teacher`)
- `src/modules/*/routes` -> route registration + middleware binding for that feature
- `src/modules/*/controllers` -> HTTP orchestration
- `src/modules/*/services` -> business logic
- `src/modules/*/validators` -> request validation schemas
- `src/common` -> shared config, middleware, Prisma, repositories, adapters, and utilities

## Test
```bash
npm test
```

<!-- Student Module -->

## Drag-and-Drop Written Exam Logic

This section documents the complete drag-and-drop answer lifecycle used by the written exam module.

### Problem Model
- A student drags a bar-line token and drops it on a music staff area.
- The drop position is converted to normalized coordinates in the range `0..1`.
- Backend compares the submitted point to the configured correct point.
- Correctness is decided by distance threshold (`tolerance`).

### Coordinate System
- `x` is horizontal position, normalized from left to right.
- `y` is vertical position, normalized from top to bottom.
- Frontend stores answer as:

```json
{
	"droppedX": 0.6231,
	"droppedY": 0.4875
}
```

Normalization formulas:

```text
normalizedX = rawX / dropAreaWidth
normalizedY = rawY / dropAreaHeight
```

### End-to-End Flow

```mermaid
flowchart TD
	A[Student drags bar-line] --> B[Frontend drop handler]
	B --> C[Convert pixel to normalized x,y]
	C --> D[Store answer droppedX,droppedY]
	D --> E[Submit written exam payload]

	E --> F[Backend submitWrittenExam]
	F --> G{Question type is drag-drop?}
	G -- No --> H[Use normal non drag-drop scoring]
	G -- Yes --> I[evaluateDragDropAnswer]

	I --> J[getAnswerDropPoint from payload]
	I --> K[getCorrectDropPoint from question config]
	I --> L[getDragDropTolerance]

	J --> M{answer point valid?}
	K --> N{correct point valid?}
	M -- No --> O[Return null evaluation]
	N -- No --> O

	M -- Yes --> P[Compute Euclidean distance]
	N -- Yes --> P
	L --> P

	P --> Q{distance <= tolerance?}
	Q -- Yes --> R[isCorrect = true]
	Q -- No --> S[isCorrect = false]

	R --> T[Add correct marks]
	S --> U[0 marks]

	R --> V[buildDragDropAttemptRow]
	S --> V
	V --> W[Persist DragDropAttempt rows]
```

### Validation Chart

```mermaid
flowchart LR
	A[Input answer] --> B{Has droppedX?}
	B -- No --> Z[Invalid for coordinate scoring]
	B -- Yes --> C[Normalize answer point]

	C --> D{Correct point available?}
	D -- No --> Z
	D -- Yes --> E[Resolve tolerance]

	E --> F[distance = sqrt((ax-cx)^2 + (ay-cy)^2)]
	F --> G{distance <= tolerance}
	G -- Yes --> H[Correct]
	G -- No --> I[Incorrect]
```

### Scoring Formula

Euclidean distance in normalized space:

```text
distance = sqrt((answerX - correctX)^2 + (answerY - correctY)^2)
```

Decision rule:

```text
if distance <= tolerance -> correct
else -> incorrect
```

### Numeric Example
- Answer point: `(0.62, 0.49)`
- Correct point: `(0.58, 0.50)`
- Tolerance: `0.08`

```text
dx = 0.62 - 0.58 = 0.04
dy = 0.49 - 0.50 = -0.01
distance = sqrt(0.04^2 + (-0.01)^2)
distance = sqrt(0.0016 + 0.0001)
distance = sqrt(0.0017)
distance ~= 0.0412
```

Since `0.0412 <= 0.08`, answer is marked correct.

### Configuration Priority
The backend resolves drag-drop configuration in this order:
1. Database config row (`DragDropQuestion`) if available.
2. Question metadata (`metadata.correctDropPoint`, `metadata.tolerance`, and related fields).
3. Built-in template fallback for staff visuals and defaults.

### Persistence Model
- Main written exam result is saved in `ExamAttempt`.
- Per drag-drop answer analytics are saved in `DragDropAttempt` with:
	- submitted point (`droppedX`, `droppedY`)
	- expected point (`correctX`, `correctY`)
	- `tolerance`
	- measured `distance`
	- `isCorrect`
	- `marksAwarded`

### Backward Compatibility
If coordinate evaluation cannot be completed (missing points), the service falls back to older drag-drop checks (zone-id/order logic) where applicable.

### Why Normalized Coordinates
- Device-independent scoring.
- Consistent behavior across different screen sizes.
- Cleaner analytics and easier threshold tuning.
- Future support for richer staff layouts without changing core scoring logic.
