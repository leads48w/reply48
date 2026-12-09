import {articles, faqs, helpEntries, matchesHelp, relatedHelp, type HelpEntry} from "@/lib/help-articles";
import {SupportIcon} from "./support-icons";

export function HelpSearch({value, onChange}: {value: string; onChange: (value: string) => void}) {
  return <label className="support-search"><SupportIcon name="search" size={18}/>
    <input type="search" aria-label="Search help articles" placeholder="Search help articles" value={value} onChange={event=>onChange(event.target.value)}/>
  </label>;
}

export function HelpList({entries,onOpen}: {entries: readonly HelpEntry[]; onOpen:(id:string)=>void}) {
  return <ul className="support-article-list">{entries.map(([id,title])=><li key={id}>
    <button type="button" onClick={()=>onOpen(id)}><SupportIcon name="book" size={17}/><span>{title}</span><SupportIcon name="arrow" size={15}/></button>
  </li>)}</ul>;
}

export function HelpResults({search,onOpen,onStart}: {search:string;onOpen:(id:string)=>void;onStart:()=>void}) {
  const groups = [
    {title:"Articles",entries:articles.filter(item=>matchesHelp(item,search))},
    {title:"FAQs",entries:faqs.filter(item=>matchesHelp(item,search))},
  ];
  if (!groups.some(group=>group.entries.length)) return <div className="support-empty">
    <h3>No articles found</h3><button className="primary" onClick={onStart}>Start a conversation</button>
  </div>;
  return groups.map(({title,entries})=>entries.length>0 && <section className="support-group" key={title}>
    <h3>{title}</h3><HelpList entries={entries} onOpen={onOpen}/>
  </section>);
}

export function HelpArticle({id,vote,onVote,onOpen,onBack,onStart}: {
  id:string;vote?:"up"|"down";onVote:(vote:"up"|"down")=>void;onOpen:(id:string)=>void;onBack:()=>void;onStart:()=>void;
}) {
  const entry = helpEntries.find(item=>item[0]===id);
  if (!entry) return null;
  return <article className="support-article">
    <button className="support-inline" type="button" onClick={onBack}><SupportIcon name="back" size={16}/> Knowledge Base</button>
    <h2>{entry[1]}</h2><p>{entry[2]}</p>
    <div className="support-vote"><span>Was this helpful?</span>
      <button type="button" aria-label="Helpful" aria-pressed={vote==="up"} onClick={()=>onVote("up")}>👍</button>
      <button type="button" aria-label="Not helpful" aria-pressed={vote==="down"} onClick={()=>onVote("down")}>👎</button>
    </div>
    <section className="support-group"><h3>Related articles</h3><HelpList entries={relatedHelp(id)} onOpen={onOpen}/></section>
    <button className="primary" type="button" onClick={onStart}>Still need help? Start a conversation</button>
  </article>;
}
