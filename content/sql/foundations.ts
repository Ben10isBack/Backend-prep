import { extra, type Exercise } from './course.ts'
export function stories(raw: string, ids: string[]): Exercise[] {
  return raw
    .trim()
    .split(/\r?\n/)
    .map((line, i) => {
      const unit = extra.find((u) => u.id === ids[Math.floor(i / 6)])!
      const [title, concept, frames, task, right, wrong, hint, question, answer] = line.split('|')
      const check = i % 6 === 5,
        correct = (i * 7 + unit.id.charCodeAt(2)) % 3 === 1 ? 0 : 1
      if (!answer || !unit) throw Error(title)
      return {
        id: unit.id + '.' + (check ? 'check' : (i % 6) + 1),
        unit,
        title,
        concept,
        task,
        hint,
        question,
        answer,
        ordered: false,
        solution: '',
        example: '',
        check,
        reading: {
          frames: frames.split('~'),
          options: correct ? [wrong, right] : [right, wrong],
          correct,
        },
      }
    })
}
export const foundations = stories(
  `What is data?|Imagine you run a repair desk. A visitor reports a broken fan. The words “fan”, the day it arrived and the repair price are data, recorded facts about something. A single fact needs context. Is 30 the price, the time in minutes or a ticket number?|A note says 30~Add a label → repair time = 30~Add the unit → repair time = 30 minutes|Which value could you safely add to a total in minutes?|30 minutes|30 rupees|A label and unit make the measurement meaningful. Mixing units silently changes the answer.|What is metadata?|It describes the data. A field name, unit and expected type help someone interpret a stored value.
Why keep a database?|A database is an organized collection of related information. A repair app can keep tickets after you close the browser and share them between desks. Keeping every change only in a page variable would lose that work on refresh. A database can also be temporary, like the exercises here.|Desk A opens ticket 17~The app saves 17 to shared storage~Desk B requests the list and sees 17|Where should both desks look for the agreed status?|The shared ticket record|A screenshot from yesterday|The shared record can be updated and retrieved again. A screenshot preserves an earlier view.|Does a database always keep data forever?|No. Persistence depends on how it is configured and used. A disposable exercise database is intentionally short-lived.
Database versus DBMS|The database contains records. A database management system, or DBMS, is the software that reads, changes and manages those records. Think about two clerks choosing the last free appointment. A DBMS can enforce a rule that prevents the same slot being stored twice.|A and B request slot 9~A saves slot 9 under a unique rule~B attempts slot 9 and the DBMS rejects the duplicate|Which part applies the stored uniqueness rule?|The database engine|The screen color|The DBMS enforces a declared rule for every writer using that database. A friendly interface can also warn the user.|What work can a DBMS do beyond storage?|It can check constraints, plan reads, coordinate transactions and recover after interruptions.
Relational databases|A relational DBMS organizes facts into tables. Each table represents one kind of thing, such as a technician or a ticket. A ticket can refer to a technician using a shared identifier. This lets the desk store the technician’s current name in one place.|Technicians → 7, Noor~Ticket 17 → technician 7~Ticket 18 → technician 7. Both point to Noor.|One technician changes their name. Where should a shared current name change?|The technician record|Every ticket description|Store the current name once and follow the identifier when displaying a ticket. A historical snapshot would be a separate requirement.|Can two tickets relate to one person?|Yes. That is a many-to-one relationship from tickets to technicians.
SQL and database products|SQL stands for Structured Query Language. A query is a request for information. SQL also defines tables and changes data. SQLite, MySQL and PostgreSQL are products that understand SQL. Their variations are called dialects. SQLite runs inside a program, while MySQL and PostgreSQL typically run as separate servers.|Question → Which tickets are open?~SQL describes the required rows~SQLite evaluates the request and returns a result|Which item is a language?|SQL|PostgreSQL|PostgreSQL implements SQL. The same basic SELECT works across these products, though date functions and other features can differ.|What is portable SQL?|It is SQL that keeps its meaning on the target engines. Test behavior as well as syntax.
Choose the right layer|The desk now has a mobile app and a browser. Both show current bookings. The team wants a rule that survives a phone going offline and reconnecting.|Two devices save the same booking~One shared service receives both requests~One stored rule decides what is valid|Which design prevents two committed bookings for the same slot?|A unique slot key in the shared database|Disabling one device’s submit button|A device cannot see every other writer. Enforce the rule in shared storage and handle a rejected request in the app.|Why keep a disabled button too?|It gives immediate feedback and can prevent accidental repeat taps even though the database is the final check.
Rows, columns and cells|A table is a grid of records. A row describes one occurrence. A column describes one property across all records. The cell where a row meets a column holds that property’s value. Headers name columns and do not count as data rows.|Headers → id, title, status~First row → 17, Fan, open~Second row → 18, Pump, closed|What is the value at row 18 and column title?|Pump|closed|Find the row with id 18, then read its title. Closed belongs to the status column.|Does a table have a guaranteed first row?|No. Display order comes from an explicit sorting rule. An ID is a value, not a position.
Types and missing values|A type describes the kind of value a column is meant to hold. INTEGER suits a count and TEXT suits a name. SQLite also stores fractional numbers as REAL and binary data as BLOB. NULL marks a missing value. A numeric-looking code such as 007 may need TEXT so it retains leading zeros.|Badge code → TEXT 007~Completed jobs → INTEGER 0~Unknown phone number → NULL|Which value says the job count is known to be zero?|0|NULL|Zero is a known count. Missing data cannot tell you how many jobs were completed.|Why store a phone number as text?|Its formatting and leading zeros matter. Arithmetic on phone numbers is meaningless.
Schemas and primary keys|A schema is the blueprint of tables, column names, types and rules. A primary key identifies a row. Pick something stable and unique. Two people can have the same name, and a name may change. A primary key can also combine more than one column.|Schema → tech(id INTEGER, name TEXT)~Records → (1, Dev), (2, Dev)~Look up id 2 → exactly one record|Which field distinguishes both people?|id|name|The schema declares id as the identifier. Repeated names are valid.|Can a pair be a key?|Yes. A course and student ID together can identify one enrollment, even though each appears many times.
Foreign keys and links|A foreign key is a rule connecting a child row to a parent key. A ticket’s tech_id can refer to tech.id. A declared and enforced foreign key blocks references to missing technicians. A nullable link can represent an unassigned ticket.|Available tech IDs → 1 and 2~Ticket 17 → tech_id 2 is valid~Ticket 18 → tech_id 9 has no matching parent|Which value points to an existing technician?|2|9|Look for the value in the parent key column. Matching column names alone do not enforce a relationship.|Can a foreign key repeat?|Yes. Many tickets can refer to the same technician unless an additional uniqueness rule prevents that.
Read a query from the browser to the table|A browser asks a backend service for data. The service decides what is allowed and asks its database. In SELECT title FROM tickets, SELECT introduces the columns to return, title is a column and FROM introduces the table. SQL keywords can be lowercase. A semicolon ends a statement. Text values use single quotes.|Browser requests the repair list~Backend sends SELECT title FROM tickets~Database returns Fan and Pump. Backend sends those titles to the page.|Which part tells SQL where to read?|FROM tickets|SELECT title|FROM identifies the source. SELECT names what to display. No JavaScript knowledge is required for the exercises.|Can reading a column rename the stored table?|No. A simple SELECT returns data and leaves the original records unchanged.
Read a miniature schema|The desk has technicians(id, name) and tickets(id, title, tech_id). A customer wants the title for every ticket. A technician might own many tickets.|Technicians → (7, Noor)~Tickets → (17, Fan, 7), (18, Pump, 7)~Requested output → Fan and Pump|Which statement returns those two titles?|SELECT title FROM tickets|SELECT name FROM technicians|Start with what one output row represents. One row per ticket means reading tickets, then choosing its title.|Which values link the tables?|The value 7 in tickets.tech_id refers to technicians.id.`,
  ['B01', 'B02'],
)
