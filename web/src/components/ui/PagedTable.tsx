import { usePager } from "./Pager";

/** Tabel terbaru dulu, per halaman, supaya kartu tidak perlu menggulir. Label kolom dipakai lagi saat baris menumpuk di layar sempit. */
export function PagedTable({ head, rows, empty, noun, size }: { head: string[]; rows: string[][]; empty: string; noun: string; size: number }) {
  const { rows: visible, pager } = usePager([...rows].reverse(), size, noun);
  if (rows.length === 0) return <p className="av-empty">{empty}</p>;
  return (
    <div className="av-tablewrap">
      <div className="av-tablewrap__head">
        <span className="av-caption">
          {rows.length} {noun}
        </span>
        {pager}
      </div>
      <div className="av-tablewrap__scroll">
        <table className="av-table">
          <thead>
            <tr>
              {head.map((title) => (
                <th key={title} scope="col">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={index}>
                {row.map((cell, i) => (
                  <td key={head[i]} data-label={head[i]} className="av-num">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
