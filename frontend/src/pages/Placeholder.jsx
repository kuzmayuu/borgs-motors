export default function Placeholder({ title, owner, text }) {
  return (
    <>
      <h1>{title}</h1>
      <div className="todo">
        <strong>{owner}: build this page</strong>
        <br />
        {text}
      </div>
    </>
  );
}
