import type { Cell } from '../../content/sql/course.ts'
export const definitions: Record<string, string> = {
  students: 'id INTEGER PRIMARY KEY,name TEXT,club TEXT,mark INTEGER',
  books: 'id INTEGER PRIMARY KEY,title TEXT,cents INTEGER,pen TEXT,author TEXT,published TEXT',
  staff: 'id INTEGER PRIMARY KEY,name TEXT,dept INTEGER,manager INTEGER,pay INTEGER',
  departments: 'id INTEGER PRIMARY KEY,name TEXT',
  shifts: 'slot TEXT PRIMARY KEY',
  plays: 'id INTEGER PRIMARY KEY,viewer INTEGER,day TEXT,minutes INTEGER',
  tech: 'id INTEGER PRIMARY KEY, name TEXT NOT NULL',
  tickets:
    'id INTEGER PRIMARY KEY, title TEXT, team TEXT, status TEXT, priority INTEGER, tech_id INTEGER, opened TEXT',
  parts: 'id INTEGER PRIMARY KEY, name TEXT, cost INTEGER',
  items: 'ticket_id INTEGER, part_id INTEGER, qty INTEGER, PRIMARY KEY(ticket_id,part_id)',
  work: 'id INTEGER PRIMARY KEY, ticket_id INTEGER, hours INTEGER',
  customers: 'id INTEGER PRIMARY KEY, name TEXT',
  orders: 'id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER, status TEXT, placed TEXT',
  visits: 'id INTEGER PRIMARY KEY, user_id INTEGER, day TEXT, points INTEGER',
  stock: 'sku TEXT PRIMARY KEY, qty INTEGER NOT NULL CHECK(qty>=0)',
  riders: 'id INTEGER PRIMARY KEY, name TEXT',
  trips: 'id INTEGER PRIMARY KEY, rider_id INTEGER, fare INTEGER, state TEXT, day TEXT',
}
export function fixture(n: number): Record<string, Cell[][]> {
  const b = n * 20
  const data: Record<string, Cell[][]> = {
    tech: [
      [1, 'Asha'],
      [2, 'Dev'],
      [3, 'Noor'],
    ],
    tickets: [
      [1, 'Pump', 'East', 'open', 3, 1, '2025-01-01'],
      [2, 'Fan', 'West', 'closed', 1, 2, '2025-01-04'],
      [3, 'Panel', 'East', 'open', 2, 1, '2025-02-01'],
      [4, 'Valve', 'West', 'open', 3, null, '2025-01-31'],
      [5, 'Motor', 'East', 'closed', 2, 2, '2025-02-10'],
    ],
    parts: [
      [1, 'Seal', 5],
      [2, 'Bolt', 2],
      [3, 'Wire', 9],
    ],
    items: [
      [1, 1, 2],
      [1, 2, 3],
      [2, 1, 1],
      [4, 3, 1],
    ],
    work: [
      [1, 1, 2],
      [2, 1, 2],
      [3, 3, 1],
      [4, 4, 3],
    ],
    customers: [
      [1, 'Mina'],
      [2, 'Lee'],
      [3, 'Ari'],
      [4, 'Bo'],
    ],
    orders: [
      [1, 1, 30, 'paid', '2025-01-02'],
      [2, 1, 30, 'paid', '2025-01-02'],
      [3, 2, 12, 'refund', '2025-01-04'],
      [4, 2, 45, 'paid', '2025-02-01'],
      [5, 1, 20, 'refund', '2025-02-03'],
      [6, 3, 12, 'refund', '2025-02-05'],
    ],
    visits: [
      [1, 1, '2025-01-01', 2],
      [2, 1, '2025-01-02', 4],
      [3, 1, '2025-01-02', 1],
      [4, 1, '2025-01-05', 5],
      [5, 2, '2025-01-02', 7],
      [6, 2, '2025-01-03', 3],
    ],
    stock: [
      ['A', 6],
      ['B', 2],
      ['C', 0],
    ],
    riders: [
      [1, 'Kim'],
      [2, 'Paz'],
      [3, 'Rio'],
    ],
    trips: [
      [1, 1, 8, 'done', '2025-01-01'],
      [2, 1, 8, 'done', '2025-01-02'],
      [3, 2, 5, 'cancel', '2025-01-02'],
      [4, 1, 6, 'done', '2025-01-02'],
    ],
  }
  if (n === 1 || n === 3) {
    data.tech.push([4, 'Dev'])
    data.tickets.push(
      [6, 'Pipe', 'West', 'open', 1, 4, '2025-01-04'],
      [7, 'Pipe', 'North', 'closed', 3, null, '2025-01-13'],
      [8, 'Panel', 'East', 'open', 3, 2, '2025-01-15'],
    )
    data.items.push([3, 1, 2], [3, 2, 5], [5, 2, 4])
    data.work.push([5, 3, 4], [6, 1, 3])
    data.customers.push([5, 'Mina'])
    data.orders.push(
      [7, 5, 70, 'paid', '2025-01-01'],
      [8, 3, 15, 'paid', '2025-02-08'],
      [9, 2, 5, 'paid', '2025-01-31'],
      [10, 2, 5, 'paid', '2025-01-31'],
    )
    data.visits.push([7, 1, '2025-01-06', 1], [8, 1, '2025-01-07', 4], [9, 2, '2025-01-07', 2])
    data.riders.push([4, 'Kim'], [5, 'Jae'])
    data.trips.push([10, 5, 12, 'done', '2025-01-01'])
    data.trips.push([5, 4, 12, 'done', '2025-01-02'], [6, 2, 20, 'done', '2025-01-03'])
    data.stock.push(['D', n === 3 ? 6 : 2])
    data.tickets.push(
      [9, 'Press', 'North', 'open', 3, null, '2025-02-01'],
      [10, 'Fan', 'East', 'open', 1, 1, '2025-01-20'],
    )
  }
  if (n === 2)
    for (const t of ['tickets', 'orders', 'trips', 'work', 'items', 'visits']) data[t] = []
  if (n === 3) {
    data.stock[2][1] = 3
    data.tickets = data.tickets.filter((r) => r[0] !== 2)
    data.items = data.items.filter((r) => r[0] !== 2)
    data.orders = data.orders.filter((r) => r[0] !== 1)
    data.orders.push(
      [11, 4, 58, 'paid', '2025-01-01'],
      [12, 4, 58, 'paid', '2025-01-02'],
      [13, 2, 8, 'paid', '2025-02-01'],
    )
    data.visits.push([10, 3, '2025-02-01', 1])
    data.trips.push(
      [11, 5, 4, 'done', '2025-01-01'],
      [7, 1, 30, 'cancel', '2025-02-01'],
      [8, 3, 20, 'done', '2025-02-01'],
      [9, 4, 4, 'done', '2025-01-01'],
    )
  }
  if (n) {
    for (const [name, rows] of Object.entries(data)) {
      if (name === 'stock') {
        rows[0][1] = [6, 1, 0, 10][n]
        rows[1][1] = n
        continue
      }
      for (const row of rows) {
        for (const i of (
          {
            tickets: [0, 5],
            items: [0, 1],
            work: [0, 1],
            orders: [0, 1],
            trips: [0, 1],
            visits: [0, 1],
          } as Record<string, number[]>
        )[name] ?? [0])
          if (row[i] !== null) row[i] = Number(row[i]) + b
        if (name === 'orders' || name === 'trips' || name === 'parts') row[2] = Number(row[2]) + n
      }
    }
  }
  const group = n === 1 || n === 3
  data.students = [
    [b + 1, 'Anya', 'Art', 70],
    [b + 2, 'Ali', 'Music', 80],
    [b + 3, 'Mei', 'Chess', null],
    [b + 4, 'Arun', 'Chess', 75],
    [b + 5, 'Ben', 'Music', 0],
    [b + 6, 'Ann', 'Music', 95],
  ]
  data.books = [
    [b + 1, '  Atlas ', 525, 'Q', 'J', '2025-02-01'],
    [b + 2, ' Sky', 500, null, 'R', '2026-02-01'],
    [b + 3, 'Up ', 99, null, null, '2025-03-10'],
  ]
  data.staff = [
    [b + 1, 'Lee', b + 1, null, 90],
    [b + 2, 'Sam', b + 1, b + 1, 70],
    [b + 3, 'Jo', b + 2, b + 1, 80],
    [b + 4, 'Kai', null, b + 2, 60],
  ]
  data.departments = [
    [b + 1, 'Design'],
    [b + 2, 'Ops'],
    [b + 3, 'Sales'],
  ]
  data.shifts = [['am'], ['pm']]
  data.plays = [
    [b + 1, 1, '2025-01-01', 10],
    [b + 2, 1, '2025-01-02', 15],
    [b + 3, 1, '2025-01-02', 5],
    [b + 4, 2, '2025-01-04', 30],
    [b + 5, 2, '2025-01-06', 20],
  ]
  if (group) {
    data.students.push(
      [b + 7, 'A', 'Art', 80],
      [b + 8, 'Alba', 'Dance', 70],
      [b + 9, 'Mika', 'Chess', 50],
      [b + 10, 'Asha', 'Art', null],
    )
    data.books.push([b + 4, ' Oz ', 700 + n, 'Y', null, '2024-12-31'])
    data.staff.push([b + 5, 'Sam', b + 2, b + 4, 80], [b + 6, 'Mo', b + 1, null, 70])
    data.shifts.push(['night'])
    data.plays.push(
      [b + 6, 3, '2025-02-01', 10],
      [b + 7, 3, '2025-02-02', 10],
      [b + 8, 1, '2025-01-03', 45],
    )
  }
  if (n === 3) {
    data.students.push([b + 11, 'Alex', 'Music', 69])
    data.plays.push([b + 9, 4, '2025-01-01', 1])
    data.staff.push([b + 7, 'Ada', b + 3, b + 5, 100])
  }
  if (n === 3)
    data.plays.push(
      [b + 10, 4, '2025-01-01', 2],
      [b + 11, 1, '2025-01-09', 45],
      [b + 12, 3, '2025-02-08', 10],
    )
  if (n === 2) for (const t of ['students', 'books', 'staff', 'plays']) data[t] = []
  return data
}
