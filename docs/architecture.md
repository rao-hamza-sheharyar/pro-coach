# ProCoach architecture

Renders in GitHub and the VS Code Markdown preview (Mermaid).

## System overview

```mermaid
flowchart LR
  subgraph Browser["Browser — frontend/ (React 19 · Vite · Tailwind · TS)"]
    direction TB
    Routes["App.tsx routes<br/>/login · /signup · /dashboard<br/>/trainer/clients · /trainer/clients/:id · /trainer/fees<br/>public: /intake/:token · /invoices/:token"]
    Frame["AppFrame<br/>auth guard · role nav"]
    Views["Views<br/>Clients table · Client profile + Workout/Meal/Fee tabs<br/>Fees · Schedules · Templates · Exercise library · Agenda"]
    UI["components/ui primitives<br/>Button · Card · Modal · Tabs · Badge · Field …"]
    Lib["lib/ — api.ts · schedulesApi.ts · exercisesApi.ts<br/>fetch + JWT (localStorage)"]
    Routes --> Frame --> Views --> UI
    Views --> Lib
  end

  subgraph Rails["Rails 7.2 API — backend/"]
    direction TB
    Ctrl["Controllers /api/v1<br/>auth · trainer/* · client/* · exercises · intake · invoices"]
    Auth["authenticate! + require_role!<br/>JwtService (HS256)"]
    Dom["Domain layer app/domains<br/>identity · coaching · plans · schedules"]
    Ser["Serializers"]
    Mail["ActionMailer<br/>invoice email"]
    Ctrl --> Auth
    Ctrl --> Dom --> Ser
    Dom --> Mail
  end

  DB[("PostgreSQL")]
  Static["public/exercises/gifs<br/>self-hosted GIFs"]
  Dataset[/"exercises-dataset<br/>(local, rake exercises:import)"/]

  Lib -- "JSON + Bearer token" --> Ctrl
  Views -- "img src" --> Static
  Dom --> DB
  Dataset -. "import 140 exercises + copy GIFs" .-> Dom
  Dataset -.-> Static
```

## Backend domains and data model

```mermaid
erDiagram
  USER ||--o{ COACHING_RELATIONSHIP : "trainer / client"
  COACHING_RELATIONSHIP ||--o| CLIENT_INTAKE : "intake form (token link)"
  COACHING_RELATIONSHIP ||--o{ COACHING_PAYMENT : "fee cycles"
  COACHING_PAYMENT ||--o| COACHING_INVOICE : "share_token"
  USER ||--o{ WORKOUT_TEMPLATE : "trainer owns"
  USER ||--o{ MEAL_PLAN_TEMPLATE : "trainer owns"
  WORKOUT_TEMPLATE ||--o{ WORKOUT_EXERCISE : has
  MEAL_PLAN_TEMPLATE ||--o{ MEAL_SLOT : has
  USER ||--o{ SCHEDULED_WORKOUT : "client calendar"
  USER ||--o{ SCHEDULED_MEAL_PLAN : "client calendar"
  USER ||--o{ PHOTO_SCHEDULE : "client calendar"
  WORKOUT_TEMPLATE ||--o{ SCHEDULED_WORKOUT : "assigned on date"
  MEAL_PLAN_TEMPLATE ||--o{ SCHEDULED_MEAL_PLAN : "assigned on date"
  EXERCISE {
    string external_id UK
    string name
    string body_part
    string sub_part
    string target_muscle
    string equipment
    jsonb secondary_muscles
    jsonb instructions
    string gif_url
    bool is_custom
  }
```

`EXERCISE` is a standalone reference library; workout template rows still hold the exercise name as text.

## Key request flows

| Flow | Path |
| --- | --- |
| Sign in | Login → `POST /auth/login` → JWT stored → `AppFrame` calls `/auth/me` and picks trainer or client nav |
| Roster | Clients table → `GET /trainer/clients` (relationship + current payment + intake status) |
| Client profile | `/trainer/clients/:id` → client detail; Workout/Meal tabs read `schedules` and template `show`; assign writes `POST /trainer/schedules/assign`; Fee tab uses `payments` |
| Intake | Public `/intake/:token` → `GET/POST /intake/:token` (no login) |
| Invoicing | Fees → `POST /trainer/payments/:id/invoice` → `POST /trainer/invoices/:id/send` (mail) → public `/invoices/:token` |
| Exercise library | `GET /exercises?q&body_part&sub_part&equipment` → cards load GIFs from the API host's `/exercises/gifs/` |

## Conventions

- The server decides "today" in the client's time zone. The UI never computes it.
- Domain code is autoloaded from `app/domains/<domain>/{models,services,serializers,mailers}`. Restart the dev server after adding a folder.
- Roles: trainers manage everything under `/trainer/*`. Clients only read `/client/*`. Exercises are readable by any signed-in user.
