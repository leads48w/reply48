export default function Loading(){return <div className="skeleton-grid" role="status" aria-label="Loading">{[0,1,2].map(i=><div className="skeleton" key={i}/>)}</div>}
