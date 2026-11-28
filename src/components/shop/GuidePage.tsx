import {Link} from '@tanstack/react-router';
import {faqSchema} from '@/lib/maintenance';
import {useSuspenseQuery} from '@tanstack/react-query';
import {pageQuery,shopQuery} from '@/lib/queries';
export function GuidePage({slug,page,shopId}:{slug:string;page:string;shopId:string}){
 const {data}=useSuspenseQuery(pageQuery(shopId,page));const {data:store}=useSuspenseQuery(shopQuery(slug));const faq=faqSchema.safeParse(data.faq);const related=store.products.filter(p=>data.related_product_ids.includes(p.id));
 return <main className="mx-auto max-w-3xl px-4 py-12"><h1 className="text-3xl font-bold sm:text-4xl">{data.title}</h1><div className="mt-6 whitespace-pre-line leading-relaxed text-muted-foreground">{data.body}</div>{faq.success&&faq.data.length>0&&<section className="mt-10 border-t border-border pt-6"><h2 className="text-2xl font-semibold">Veelgestelde vragen</h2>{faq.data.map(f=><div className="mt-5" key={f.question}><h3 className="font-semibold">{f.question}</h3><p className="mt-2 text-muted-foreground">{f.answer}</p></div>)}</section>}{related.length>0&&<section className="mt-10 border-t border-border pt-6"><h2 className="text-2xl font-semibold">Gerelateerde producten</h2><ul className="mt-4 space-y-3">{related.map(p=><li key={p.id}><Link className="text-primary underline" to="/s/$slug/p/$product" params={{slug,product:p.slug}}>{p.name}</Link></li>)}</ul></section>}</main>;
}
