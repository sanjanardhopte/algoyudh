export default function CodeBlock({ code }) {
  return (
    <pre className="qz-code">
      {code.split(/(_{3,})/).map((part, i) =>
        /^_{3,}$/.test(part) ? <mark key={i} className="blank">{'          '}</mark> : part
      )}
    </pre>
  );
}