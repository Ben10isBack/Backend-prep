import type { Cell } from '../../content/sql/course.ts'
export const sheetSchema: Record<string, string> = {
  members: 'id INTEGER PRIMARY KEY, name TEXT, city TEXT, joined TEXT',
  sales: 'id INTEGER PRIMARY KEY, member_id INTEGER, day TEXT, amount INTEGER, state TEXT',
  credits: 'id INTEGER PRIMARY KEY, sale_id INTEGER, amount INTEGER',
  logins: 'id INTEGER PRIMARY KEY, member_id INTEGER, day TEXT, device TEXT',
  parcels: 'id INTEGER PRIMARY KEY, sale_id INTEGER, zone TEXT, sent TEXT, delivered TEXT',
}
export function sheetData(n: number): Record<string, Cell[][]> {
  const d: Record<string, Cell[][]> = {
    members: [
      [1, 'Asha', 'Pune', '01-01'],
      [2, 'Dev', 'Delhi', '01-02'],
      [3, 'Aman', 'Pune', '01-02'],
      [4, 'Lea', null, '01-14'],
      [5, 'Jay', 'Delhi', '02-01'],
    ],
    sales: [
      [1, 1, '01-01', 30, 'paid'],
      [2, 1, '01-03', 50, 'paid'],
      [3, 2, '01-04', 80, 'paid'],
      [4, 3, '01-05', 60, 'void'],
      [5, 1, '02-01', 40, 'paid'],
      [6, 2, '02-01', 40, 'paid'],
      [7, 4, '02-02', 15, 'paid'],
      [8, 2, '02-02', 90, 'void'],
      [9, 4, '02-02', 15, 'paid'],
      [23, 5, '02-04', 20, 'paid'],
    ],
    credits: [
      [1, 1, 10],
      [2, 1, 5],
      [3, 3, 80],
      [4, 7, 5],
    ],
    logins: [
      [1, 1, '01-01', 'web'],
      [2, 1, '01-02', 'app'],
      [3, 1, '01-02', 'web'],
      [4, 1, '01-03', 'app'],
      [5, 2, '01-04', 'app'],
      [6, 2, '01-06', 'web'],
      [7, 3, '01-02', 'web'],
      [8, 3, '01-03', 'web'],
      [9, 1, '01-09', 'app'],
      [10, 2, '01-06', 'web'],
    ],
    parcels: [
      [1, 1, 'East', '01-02', '01-04'],
      [2, 2, 'West', '01-03', null],
      [3, 3, 'East', '01-05', '01-11'],
      [4, 5, 'North', '02-01', '02-02'],
      [5, 6, 'East', '02-03', null],
      [6, 9, 'North', '02-02', '02-05'],
      [7, 1, 'North', '01-03', '01-06'],
    ],
  }
  if (n === 1)
    d.parcels.push(
      [13, 10, 'East', '02-02', null],
      [14, 11, 'South', '02-02', null],
      [15, 10, 'North', '02-02', null],
    )
  if (n === 2) {
    for (const t of ['sales', 'credits', 'logins', 'parcels']) d[t] = []
    d.members = d.members.slice(0, 2)
  }
  if (n === 1 || n === 3) {
    d.members.push(
      [6, 'Asha', 'Pune', '01-01'],
      [7, 'Anna', 'Goa', '01-01'],
      [8, 'Kira', 'Goa', '01-02'],
    )
    d.sales.push(
      [10, 6, '01-31', 80, 'paid'],
      [11, 6, '01-31', 80, 'paid'],
      [12, 7, '01-01', 30, 'paid'],
      [13, 7, '01-07', 70, 'paid'],
      [14, 7, '01-08', 30, 'paid'],
      [15, 8, '01-10', 40, 'void'],
      [16, 3, '01-31', 30, 'paid'],
      [17, 3, '01-31', 50, 'paid'],
      [18, 7, '03-01', 99, 'void'],
    )
    d.credits.push([5, 10, 40], [6, 10, 40], [7, 11, 10], [8, 12, 30], [9, 16, 10])
    d.logins.push(
      [23, 6, '01-01', 'web'],
      [11, 6, '01-02', 'web'],
      [12, 6, '01-03', 'app'],
      [13, 6, '01-05', 'app'],
      [14, 6, '01-06', 'app'],
      [15, 6, '01-07', 'app'],
      [16, 7, '01-02', 'app'],
      [17, 7, '01-02', 'app'],
      [18, 8, '01-10', 'web'],
    )
    d.parcels.push(
      [16, 10, 'West', '02-01', '02-01'],
      [8, 11, 'West', '02-01', null],
      [9, 16, 'East', '01-31', '02-03'],
      [10, 12, 'South', '01-01', null],
      [11, 13, 'South', '01-07', null],
    )
  }
  if (n === 3) {
    d.members.push([9, 'Al', null, '02-01'])
    d.sales.push(
      [19, 9, '02-01', 100, 'paid'],
      [20, 9, '02-01', 20, 'paid'],
      [21, 9, '02-01', 90, 'void'],
      [22, 9, '02-02', 20, 'paid'],
    )
    d.sales[0][3] = 75
    d.sales[1][3] = 25
    d.credits.push([13, 1, 55])
    d.credits.push([10, 19, 100], [11, 20, 10], [12, 20, 10])
    d.logins.push(
      [19, 9, '02-01', 'app'],
      [20, 9, '02-02', 'app'],
      [21, 9, '02-03', 'web'],
      [22, 9, '02-04', 'web'],
    )
    d.parcels.push([12, 19, 'West', '02-01', '02-10'])
  }
  for (const [name, rows] of Object.entries(d))
    for (const row of rows) {
      row[0] = Number(row[0]) + n * 100
      if (name !== 'members') row[1] = Number(row[1]) + n * 100
      for (let i = 0; i < row.length; i++)
        if (/^\d\d-\d\d$/.test(String(row[i]))) row[i] = '2025-' + row[i]
    }
  return d
}
