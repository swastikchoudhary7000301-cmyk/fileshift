import {LoaderCircle,Search} from 'lucide-react';
export function PageHeader({eyebrow,title,description,action}){return <div className="page-header"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action}</div>}
export function Status({value}){return <span className={`status status-${String(value).toLowerCase().replaceAll(' ','-')}`}>{value}</span>}
export function Loading(){return <div className="loading"><LoaderCircle className="spin" size={20}/> Loading…</div>}
export function Empty({title='Nothing here yet',text='Records will appear here when available.'}){return <div className="empty"><div className="empty-icon"><Search size={20}/></div><b>{title}</b><span>{text}</span></div>}
export function ErrorMessage({message}){return message?<div className="error-message">{message}</div>:null}
export function SuccessMessage({message}){return message?<div className="success-message">{message}</div>:null}
