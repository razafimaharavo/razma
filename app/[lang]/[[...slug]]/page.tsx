import { notFound } from "next/navigation";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Globe2,
  CodeXml,
  ShieldCheck,
  Zap,
  Handshake,
  PanelsTopLeft,
  ClipboardList,
  Mails,
  FileCheck2,
  MapPin,
  Layers,
  Server,
} from "lucide-react";
import {
  dictionaries,
  Lang,
  routes,
  projects,
  tech,
  languages,
  origin,
  answers,
} from "../../../content";
import { TechLogo } from "../../tech-logo";
import { Chat } from "../../chat";
import { Controls, Contact, TechCarousel } from "../../controls";
import { Art } from "../../art";
type Props = { params: Promise<{ lang: string; slug?: string[] }> };
export const generateStaticParams = () =>
  routes.map((route) => ({ slug: route ? route.split("/") : [] }));
async function context({ params }: Props) {
  const { lang: locale, slug } = await params;
  const lang = locale as Lang;
  if (!languages.includes(lang)) notFound();
  const d = dictionaries[lang],
    route = (slug || []).join("/"),
    id = routes.indexOf(route);
  const path = route ? route + "/" : "";
  if (id < 0) notFound();
  const title = id === 0 ? d.studio : d.nav[id] || projects[id - 9];
  return { lang, d, id, path, title };
}
export async function generateMetadata(props: Props) {
  const { lang, d, id, path, title } = await context(props);
  const url = origin + "/" + lang + "/" + path;
  const description = [
    d.intro,
    d.services.join(" "),
    d.projects.join(" "),
    d.about,
    d.team,
    d.contact,
    d.questions.join(" "),
    d.privacy,
    d.legal,
    ...d.projects,
  ][id].slice(0, 180);
  return {
    title: title + " | RAZMA",
    description,
    alternates: {
      canonical: url,
      languages: {
        ...Object.fromEntries(
          languages.map((l) => [l, origin + "/" + l + "/" + path]),
        ),
        "x-default": origin + "/fr/" + path,
      },
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "RAZMA",
      locale: lang,
      images: [origin + "/share.png"],
    },
  };
}
export default async function Page(props: Props) {
  const { lang, d, id, path, title } = await context(props);
  const href = (i: number) => "/" + lang + "/" + (i ? routes[i] + "/" : "");
  const link = (i: number) => (
    <a key={i} aria-current={id === i ? "page" : undefined} href={href(i)}>
      {d.nav[i]}
    </a>
  );
  const logo = (
    <a href={href(0)} className="logo" aria-label={"RAZMA · " + d.nav[0]}>
      <Image
        src="/logo.png"
        width={600}
        height={141}
        alt="RAZMA"
        loading="eager"
      />
      <Image
        src="/night.png"
        width={600}
        height={141}
        alt="RAZMA"
        loading="eager"
      />
    </a>
  );
  const cta = (
    <a className="btn" href={id === 0 ? "#contact" : href(5)}>
      {d.cta}
      <ArrowRight />
    </a>
  );
  const heading = (n: number, i: number) => (
    <>
      <span className="kicker">{d.nav[n]}</span>
      <h2>{d.head[i]}</h2>
    </>
  );
  const home = id === 0;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "RAZMA",
            url: origin,
            logo: origin + "/logo.png",
            slogan: "Your vision. Our technology.",
          }),
        }}
      />
      <a className="skip" href="#main">
        {d.chat[10]}
      </a>
      <header>
        <div className="wrap flex items-center justify-between gap-3">
          {logo}
          <nav>{[1, 2, 3, 4, 6].map(link)}</nav>
          <Controls d={d} lang={lang} path={path}>
            {[0, 1, 2, 3, 4, 5, 6].map(link)}
          </Controls>
          <a className="btn" href={href(5)}>
            {d.nav[5]}
            <ArrowUpRight />
          </a>
        </div>
      </header>
      <main id="main">
        {home ? (
          <>
            <section className="hero">
              <div className="wrap">
                <div>
                  <span className="kicker">
                    <i />
                    {d.studio}
                  </span>
                  <h1>
                    {d.hero[0]}
                    <br />
                    {d.hero[1]} <em>{d.hero[2]}</em>
                  </h1>
                  <p>{d.intro}</p>
                  <div className="flex flex-wrap gap-3">
                    {cta}
                    <a className="btn ghost" href="#services">
                      {d.explore}
                    </a>
                  </div>
                  <div className="location flex gap-2 items-center flex-wrap">
                    <Globe2 />
                    {d.place}
                    <span>{d.global}</span>
                  </div>
                </div>
                <Art a={d.art} />
              </div>
            </section>
            <div className="strip wrap grid grid-cols-2 lg:grid-cols-4">
              {[CodeXml, ShieldCheck, Zap, Handshake].map((Icon, i) => (
                <div key={i}>
                  <Icon />
                  <div>
                    <strong>{d.strip[2 * i]}</strong>
                    <small>{d.strip[2 * i + 1]}</small>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <section className="hero inner">
            <div className="wrap">
              <span className="kicker">
                RAZMA / {id >= 9 ? d.nav[2] : d.place}
              </span>
              <h1>{title}</h1>
              {id !== 5 && id < 7 && cta}
            </div>
          </section>
        )}
        {(home || id === 1) && (
          <>
            <TechCarousel title={d.stack} labels={d.scroll}>
              {tech.map((name) => (
                <li key={name}>
                  <TechLogo name={name} />
                  {name}
                </li>
              ))}
            </TechCarousel>
            <section id="services" className="wrap blockspace">
              {heading(1, 0)}
              <div className="cards grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[PanelsTopLeft, Layers, Server, ShieldCheck].map((Icon, i) => (
                  <article key={i}>
                    <Icon />
                    <h3>{d.titles[i]}</h3>
                    <p>{d.services[i]}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        )}
        {(home || id === 2 || id >= 9) && (
          <section className="tint">
            <div className="wrap blockspace">
              {id < 9 && heading(2, 1)}
              <div className={id < 9 ? "grid md:grid-cols-2 gap-7" : "detail"}>
                {projects.map((name, i) =>
                  id < 9 || id === 9 + i ? (
                    <article key={name}>
                      <a
                        href={
                          id >= 9
                            ? "/" + routes[i + 9].slice(5) + ".webp"
                            : href(i + 9)
                        }
                      >
                        <Image
                          alt={name + " · " + d.tags[i]}
                          width={1440}
                          height={i ? 740 : 960}
                          src={"/" + routes[i + 9].slice(5) + ".webp"}
                          loading={home ? "lazy" : "eager"}
                        />
                      </a>
                      <span className="kicker">{d.tags[i]}</span>
                      <h3>{name}</h3>
                      <p>{d.projects[i]}</p>
                      {id >= 9 ? (
                        <>
                          <p>{d.details[i]}</p>
                          {cta}
                        </>
                      ) : (
                        <a className="more" href={href(i + 9)}>
                          {d.view}
                          <ArrowRight />
                        </a>
                      )}
                    </article>
                  ) : null,
                )}
              </div>
            </div>
          </section>
        )}
        {(home || id === 1 || id === 3) && (
          <section className="wrap blockspace">
            <h2>{d.head[2]}</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {d.steps.map((t, i) => (
                <div key={t} className="step">
                  <b>0{i + 1}</b>
                  <h3>{d.phases[i]}</h3>
                  <p>{t}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        {(home || id === 3 || id === 4) && (
          <section className="team">
            <div className="wrap blockspace">
              {heading(4, 3)}
              <p>{d.about}</p>
              <p>{d.team}</p>
              {home ? link(4) : cta}
            </div>
          </section>
        )}
        {(home || id === 5) && (
          <section className="wrap blockspace request" id="contact">
            <div>
              {heading(5, 4)}
              <p>{d.contact}</p>
              <div className="follow-up">
                <h3>{d.followUp[0]}</h3>
                <ol>
                  {[ClipboardList, Mails, FileCheck2].map((Icon, i) => (
                    <li key={i}>
                      <span>
                        <Icon aria-hidden="true" />
                      </span>
                      <div>
                        <strong>{d.followUp[1 + i * 2]}</strong>
                        <p>{d.followUp[2 + i * 2]}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="contact-location">
                <MapPin aria-hidden="true" />
                <div>
                  <strong>{d.place}</strong>
                  <small>{d.global}</small>
                </div>
              </div>
            </div>
            <Contact lang={lang} d={d} />
          </section>
        )}
        {id === 6 && (
          <section className="wrap blockspace">
            {d.questions.map((q, i) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{answers(d)[[5, 6, 8, 9, 10, 11][i]]}</p>
              </details>
            ))}
          </section>
        )}
        {(id === 7 || id === 8) && (
          <div className="wrap blockspace">
            <p>{id === 7 ? d.privacy : d.legal}</p>
            {cta}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap flex flex-wrap gap-8 justify-between">
          <div>
            {logo}
            <small lang="en">Your vision. Our technology.</small>
          </div>
          <div className="grid gap-3">{[1, 2, 3, 4].map(link)}</div>
          <div className="grid gap-3">{[5, 6, 7, 8].map(link)}</div>
        </div>
      </footer>
      <Chat lang={lang} d={d} />
    </>
  );
}
