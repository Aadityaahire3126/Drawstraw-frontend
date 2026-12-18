
1. How did you model employees, brands, processes, pods, and their relationships?

I have created separate collections for Employees, Brands, Processes and Pods in MongoDB.
Assignments are used to connect an employee with a particular brand and process. I have also added Working Rules to decide on which days a process should operate.
Roster entries store the employee, assignment, date and status. This makes it easier to manage and track the monthly schedule.

2. How does your system generate a roster and check the constraints?

When the admin generates a roster, the system checks each day of the selected month and the active employees.
It checks their assignments, approved leaves, weekly offs, working rules and holidays before creating entries.
The roster is first saved as a draft. After that, the admin can validate it and check if there are any conflicts before publishing it.

 3. How did you handle single-resource brands and brands with multiple employees?

I have used assignments to decide which employee is working on which brand and process.

If multiple employees are assigned to the same process, the system can consider their assignments separately while generating the roster.
Currently, I have not added a separate resource capacity or workload balancing algorithm. It can be added in future improvements.

 4. What happens if an employee is unavailable on a required working day?

If an employee has approved leave, the system creates a leave entry instead of assigning work to them.
I have also added a backup suggestion feature. It checks for other active employees assigned to the same brand and process.

Employees who are already scheduled that day or have a weekly off are not included in the suggestions. The admin can then choose a suitable backup employee.

 5. How does your system handle conflicts or insufficient staffing?

i have created separate services for roster validation and conflict detection.

They check things like duplicate scheduling, inactive employees, weekly-off conflicts, missing assignments and assignment date issues.

The system also provides backup employee suggestions when someone is unavailable.

if errors or conflicts are found, the roster cannot be approved or published until they are resolved. For insufficient staffing, the admin can review the available backup suggestions.

 6. What did you automate and what did you keep under admin control?

I automated monthly roster generation, leave checks, weekly-off checks, holiday checks, validation and conflict detection.

Some things are kept under admin control, like editing roster entries, selecting backup employees, reviewing conflicts and publishing the final roster.

I kept these actions manual because the admin should have the final decision instead of the system making every change automatically.

 7. What would you change if the company doubled its team and brand count?

If the company grows, I would improve database queries and add pagination wherever needed.

I would also move roster generation to background jobs so that larger rosters can be processed without slowing down the application.

Another improvement would be better workload distribution between employees.

 8. What would you improve if you had one extra week?

I would first work on improving the roster generation logic.

I would like to add better workload balancing and automatic backup reassignment. I would also test more cases related to leaves, holidays and employee availability.

Apart from that, I would improve the dashboard to show staffing gaps and roster conflicts more clearly.