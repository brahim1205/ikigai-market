export default function Stars({ value, size = 'text-base' }: { value: number; size?: string }) {
  return (
    <div className="flex items-center gap-1" aria-label={`${value} sur 5`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <i
          key={index}
          className={`${index < value ? 'ri-star-fill text-yellow-400' : 'ri-star-line text-gray-300'} ${size}`}
        ></i>
      ))}
    </div>
  );
}
