# WorkPulse – Dashboard Redesign

## Three questions the dashboard must answer within 5 seconds

1. **What needs immediate attention?**
   Identify overdue and blocked jobs immediately.

2. **What must be completed today?**
   Identify jobs with today's deadlines.

3. **How is the overall work progressing?**
   Understand completed work, current statuses and client workload.

## Design decisions

- Move overdue and blocked work to a prominent attention section.
- Add summary cards for overdue, blocked, due today and completed jobs.
- Group job information into a searchable and filterable work list.
- Keep client, brand, job ID, type, priority, owners, status and due date accessible.
- Add light and dark themes and responsive layouts.

## Data handling

- Read actual job and team information from the supplied JSON files.
- Use the `today` value from `work-items.json` for deadline calculations.
- Support normal, empty and overloaded data states.