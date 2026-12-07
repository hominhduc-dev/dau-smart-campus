import { cn } from "@/lib/cn";

/** Bảng dữ liệu Admin: tiêu đề nhỏ màu muted, dòng phân cách nhạt, cuộn ngang trên màn hẹp */
export function Table({ head, children, className }: { head: React.ReactNode[]; children: React.ReactNode; className?: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className={cn("w-full border-separate border-spacing-0 text-[12.5px]", className)}>
        <thead>
          <tr className="text-left text-[11.5px] text-muted">
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap border-b border-line px-2.5 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child_td]:border-b-0">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("border-b border-[#eef1f4] px-2.5 py-2.5 align-top", className)} {...props} />;
}
