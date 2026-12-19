export default function Opt({ list, all }: { list: string[]; all?: string }) {
  return (
    <>
      {all !== undefined && <option value="">{all}</option>}
      {list.map((x) => (
        <option key={x} value={x}>{x}</option>
      ))}
    </>
  );
}
