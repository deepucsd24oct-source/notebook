import { TemplateItem } from '../types';

export const BUILT_IN_TEMPLATES: TemplateItem[] = [
  // Personal
  {
    id: 'tpl_daily_journal',
    title: 'Daily Journal',
    category: 'Personal',
    description: 'Reflect on wins, energy, and focus points from today.',
    content: '<h2>Date & Mood</h2><p>How I feel today:</p><h2>Top 3 Highlights</h2><ul><li>Highlight 1</li><li>Highlight 2</li><li>Highlight 3</li></ul><h2>Lessons Learned</h2><p>What stood out today?</p><h2>Tomorrow Focus</h2><ol><li>First priority</li><li>Second priority</li></ol>',
  },
  {
    id: 'tpl_gratitude_journal',
    title: 'Gratitude Journal',
    category: 'Personal',
    description: 'Simple morning or evening gratitude log.',
    content: '<h2>Three Things I Appreciate</h2><ol><li></li><li></li><li></li></ol><h2>Someone Who Helped Me</h2><p></p><h2>One Small Moment to Remember</h2><p></p>',
  },
  {
    id: 'tpl_personal_goals',
    title: 'Personal Goals',
    category: 'Personal',
    description: 'Quarterly goals broken into weekly milestones.',
    content: '<h1>Quarterly Goals</h1><h2>Core Objective</h2><p>Define the single outcome that matters most.</p><h2>Key Milestones</h2><ul><li>Week 1–4:</li><li>Week 5–8:</li><li>Week 9–12:</li></ul><h2>Obstacles & Plan</h2><p></p>',
  },
  {
    id: 'tpl_daily_planner',
    title: 'Daily Planner',
    category: 'Personal',
    description: 'Time-blocked schedule for focused execution.',
    content: '<h2>Must-Finish Today</h2><ol><li></li><li></li><li></li></ol><h2>Schedule</h2><ul><li>08:00 — Morning routine</li><li>09:30 — Deep work block</li><li>13:00 — Break & lunch</li><li>15:00 — Meetings / follow-ups</li><li>18:00 — Review & wrap-up</li></ul><h2>Notes</h2><p></p>',
  },
  {
    id: 'tpl_habit_review',
    title: 'Habit Tracker Log',
    category: 'Personal',
    description: 'Weekly consistency check-in sheet.',
    content: '<h2>Weekly Habit Review</h2><ul><li>Hydration: 0 / 7 days</li><li>Reading: 0 / 7 days</li><li>Exercise: 0 / 7 days</li><li>Sleep on time: 0 / 7 days</li></ul><h2>Adjustments for Next Week</h2><p></p>',
  },

  // Education
  {
    id: 'tpl_class_notes',
    title: 'Class Notes',
    category: 'Education',
    description: 'Structured lecture summary with questions and key terms.',
    content: '<h1>Course / Topic</h1><p>Instructor: · Date:</p><h2>Key Concepts</h2><ul><li>Concept 1</li><li>Concept 2</li></ul><h2>Important Definitions</h2><p></p><h2>Open Questions</h2><ul><li></li></ul><h2>Review Summary</h2><p></p>',
  },
  {
    id: 'tpl_exam_prep',
    title: 'Exam Preparation',
    category: 'Education',
    description: 'Topic checklist, weak areas, and revision schedule.',
    content: '<h1>Exam Prep Plan</h1><p>Subject: · Exam Date:</p><h2>High-Weight Topics</h2><ul><li>Topic A</li><li>Topic B</li></ul><h2>Needs Extra Practice</h2><ul><li></li></ul><h2>Revision Rounds</h2><ol><li>Round 1: Read notes</li><li>Round 2: Practice problems</li><li>Round 3: Timed mock paper</li></ol>',
  },
  {
    id: 'tpl_assignment_tracker',
    title: 'Assignment Tracker',
    category: 'Education',
    description: 'Track submissions, requirements, and grading weight.',
    content: '<h2>Assignment Overview</h2><p>Title: · Due Date: · Weight:</p><h2>Requirements Checklist</h2><ul><li>Outline approved</li><li>Research sources collected</li><li>First draft written</li><li>Proofread & submitted</li></ul>',
  },
  {
    id: 'tpl_study_timetable',
    title: 'Study Timetable',
    category: 'Education',
    description: 'Weekly study block template across subjects.',
    content: '<h2>Weekly Study Blocks</h2><ul><li>Monday — Core Theory (90m)</li><li>Tuesday — Problem Solving (90m)</li><li>Wednesday — Reading & Notes (60m)</li><li>Thursday — Lab / Project Work (120m)</li><li>Friday — Revision Quiz (60m)</li><li>Weekend — Review & Catch-up</li></ul>',
  },
  {
    id: 'tpl_project_doc',
    title: 'Project Documentation',
    category: 'Education',
    description: 'Clean technical or academic project report structure.',
    content: '<h1>Project Title</h1><h2>1. Problem Statement</h2><p></p><h2>2. Objectives & Scope</h2><ul><li></li></ul><h2>3. Architecture / Method</h2><p></p><h2>4. Results & Findings</h2><p></p><h2>5. References</h2><ol><li></li></ol>',
  },

  // Professional
  {
    id: 'tpl_meeting_notes',
    title: 'Meeting Notes',
    category: 'Professional',
    description: 'Agenda, decisions, and clear action owners.',
    content: '<h1>Meeting Title</h1><p>Date: · Attendees:</p><h2>Agenda</h2><ol><li></li><li></li></ol><h2>Key Decisions</h2><ul><li></li></ul><h2>Action Items</h2><ul><li>Owner — Task — Due date</li></ul>',
  },
  {
    id: 'tpl_project_planning',
    title: 'Project Planning',
    category: 'Professional',
    description: 'Scope, risks, timeline, and stakeholder summary.',
    content: '<h1>Project Plan</h1><h2>Objective</h2><p></p><h2>Deliverables</h2><ul><li></li></ul><h2>Timeline</h2><ul><li>Phase 1:</li><li>Phase 2:</li><li>Launch:</li></ul><h2>Risks & Mitigations</h2><p></p>',
  },
  {
    id: 'tpl_work_report',
    title: 'Work Reports',
    category: 'Professional',
    description: 'Weekly progress status memo for your team.',
    content: '<h2>Weekly Status Report</h2><h2>Completed This Week</h2><ul><li></li></ul><h2>In Progress</h2><ul><li></li></ul><h2>Blockers</h2><ul><li>None</li></ul><h2>Next Week Plan</h2><ol><li></li></ol>',
  },
  {
    id: 'tpl_business_ideas',
    title: 'Business Ideas',
    category: 'Professional',
    description: 'Evaluate a concept across audience, value, and cost.',
    content: '<h1>Idea Name</h1><h2>Problem</h2><p></p><h2>Target Customer</h2><p></p><h2>Value Proposition</h2><p></p><h2>Revenue Model</h2><p></p><h2>First Validation Step</h2><p></p>',
  },
  {
    id: 'tpl_interview_prep',
    title: 'Interview Preparation',
    category: 'Professional',
    description: 'Role research, STAR stories, and questions to ask.',
    content: '<h1>Interview Prep</h1><p>Company: · Role:</p><h2>Key Requirements</h2><ul><li></li></ul><h2>STAR Stories</h2><ol><li>Leadership example</li><li>Problem-solving example</li><li>Team conflict example</li></ol><h2>Questions for Interviewer</h2><ul><li></li></ul>',
  },

  // Finance
  {
    id: 'tpl_monthly_budget',
    title: 'Monthly Budget',
    category: 'Finance',
    description: 'Income, fixed expenses, variable spend, and savings.',
    content: '<h1>Monthly Budget</h1><h2>Income</h2><p>Primary Income:</p><h2>Fixed Bills</h2><ul><li>Rent / Housing:</li><li>Utilities & Internet:</li><li>Subscriptions:</li></ul><h2>Variable Spending</h2><ul><li>Food & Groceries:</li><li>Travel:</li><li>Entertainment:</li></ul><h2>Savings Goal</h2><p></p>',
  },
  {
    id: 'tpl_expense_log',
    title: 'Expense Tracker Sheet',
    category: 'Finance',
    description: 'Manual quick log for daily spending notes.',
    content: '<h2>Weekly Expense Notes</h2><ul><li>Day — Item — Category — Amount</li></ul><h2>Notes on Overspending</h2><p></p>',
  },
  {
    id: 'tpl_savings_planner',
    title: 'Savings Planner',
    category: 'Finance',
    description: 'Track a target fund with milestone check-ins.',
    content: '<h1>Savings Goal</h1><p>Target Amount: · Target Date:</p><h2>Monthly Contribution</h2><p></p><h2>Milestones</h2><ul><li>25%:</li><li>50%:</li><li>75%:</li><li>100%:</li></ul>',
  },
  {
    id: 'tpl_bill_tracker',
    title: 'Bill Payment Tracker',
    category: 'Finance',
    description: 'Keep recurring monthly due dates organized.',
    content: '<h2>Recurring Bills</h2><ul><li>Electricity — Due day:</li><li>Internet — Due day:</li><li>Phone — Due day:</li><li>Insurance — Due day:</li><li>Rent — Due day:</li></ul>',
  },

  // Lifestyle
  {
    id: 'tpl_shopping_list',
    title: 'Shopping List',
    category: 'Lifestyle',
    description: 'Grouped grocery and household errands list.',
    content: '<h2>Groceries</h2><ul><li>Produce</li><li>Staples</li><li>Dairy & Protein</li></ul><h2>Household</h2><ul><li></li></ul><h2>Other Errands</h2><ul><li></li></ul>',
  },
  {
    id: 'tpl_travel_planner',
    title: 'Travel Planner',
    category: 'Lifestyle',
    description: 'Itinerary, bookings, and packing checklist.',
    content: '<h1>Trip Destination</h1><p>Dates:</p><h2>Bookings</h2><ul><li>Flight / Train:</li><li>Stay:</li></ul><h2>Day-by-Day Itinerary</h2><ol><li>Day 1:</li><li>Day 2:</li></ol><h2>Packing List</h2><ul><li>Documents & ID</li><li>Chargers</li><li>Essentials</li></ul>',
  },
  {
    id: 'tpl_workout_planner',
    title: 'Workout Planner',
    category: 'Lifestyle',
    description: 'Training split with sets, reps, and progression notes.',
    content: '<h2>Training Session</h2><p>Focus: · Duration:</p><h2>Warm-up</h2><p></p><h2>Exercises</h2><ol><li>Exercise — Sets × Reps</li><li>Exercise — Sets × Reps</li><li>Exercise — Sets × Reps</li></ol><h2>Cooldown & Notes</h2><p></p>',
  },
  {
    id: 'tpl_meal_planner',
    title: 'Meal Planner',
    category: 'Lifestyle',
    description: 'Plan weekly breakfasts, lunches, and dinners.',
    content: '<h2>Weekly Meal Plan</h2><ul><li>Monday — B / L / D:</li><li>Tuesday — B / L / D:</li><li>Wednesday — B / L / D:</li><li>Thursday — B / L / D:</li><li>Friday — B / L / D:</li><li>Weekend — Prep & Notes:</li></ul>',
  },
  {
    id: 'tpl_birthday_planner',
    title: 'Birthday Planner',
    category: 'Lifestyle',
    description: 'Guest list, gifts, venue, and timeline checklist.',
    content: '<h1>Birthday Celebration</h1><p>Date: · Venue:</p><h2>Guest List</h2><ul><li></li></ul><h2>Food & Cake</h2><p></p><h2>Gift Ideas</h2><ul><li></li></ul><h2>Checklist</h2><ul><li>Send invites</li><li>Confirm booking</li><li>Prepare playlist</li></ul>',
  },
];
