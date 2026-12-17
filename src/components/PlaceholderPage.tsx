import { TEXT } from "../data/siteText.ts";

type Props = {
  title: string;
  body: string;
};

export default function PlaceholderPage({ title, body }: Props) {
  return (
    <main className="page page--other">
      <a className="back-link" href="#/">
        {TEXT.backHome}
      </a>
      <h1 className="page-title">{title}</h1>
      <p>{body}</p>
    </main>
  );
}
