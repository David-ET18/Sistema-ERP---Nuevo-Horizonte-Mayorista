interface Props {
  rows?: number
  columns: number
}

/** Filas de esqueleto con shimmer para tablas en carga. */
export default function TableSkeleton({ rows = 6, columns }: Props) {
  return (
    <>
      {Array.from({ length: rows }).map((_, fila) => (
        <tr key={fila} className="border-t border-gray-100">
          {Array.from({ length: columns }).map((__, col) => (
            <td key={col} className="px-4 py-3.5">
              <div
                className={`skeleton h-3 ${
                  col === 0 ? 'w-32' : col === columns - 1 ? 'ml-auto w-16' : 'w-20'
                }`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
