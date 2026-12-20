/** columns: [{key, header, render?(row), className?}] */
export default function DataTable({ columns, rows, rowKey = 'id', empty = 'No records.' }) {
  return (
    <div className="overflow-x-auto border border-light-outline-variant rounded-md bg-light-surface-container-lowest">
      <table className="w-full text-left font-body text-body-md">
        <thead className="bg-light-surface-container-low text-light-on-surface-variant">
          <tr>{columns.map((c) => <th key={c.key} scope="col" className={`px-gutter-md py-3 font-label text-label-md whitespace-nowrap ${c.className || ''}`}>{c.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-light-outline-variant">
          {rows.length === 0 && <tr><td colSpan={columns.length} className="px-gutter-md py-gutter-xl text-center text-light-on-surface-variant">{empty}</td></tr>}
          {rows.map((row) => (
            <tr key={row[rowKey]} className="hover:bg-primary-tint/20">
              {columns.map((c) => <td key={c.key} className={`px-gutter-md py-3 align-middle ${c.className || ''}`}>{c.render ? c.render(row) : row[c.key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
