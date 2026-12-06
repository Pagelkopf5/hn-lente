"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronDown, ChevronRight, Clock3, ExternalLink, MessageCircle, Moon, RotateCw, Sun, TrendingUp } from "lucide-react";

type Story = { id: number; title: string; url: string | null; author: string; points: number; comments: number; createdAt: string; text: string | null };
type Comment = { id: number; author: string | null; text: string | null; created_at: string; children: Comment[] };
type Item = { children: Comment[] };
type Article = { content: string; siteName: string | null };
const periods = [{ value: "1", label: "24 horas" }, { value: "7", label: "7 dias" }, { value: "30", label: "30 dias" }];
const portions = [1, 5, 10, 20, 40];
const API_BASE = import.meta.env.VITE_API_BASE || "https://hn-lente.gabriel-pagelkopf.chatgpt.site";
const relative = (value: string) => { const h = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3600000)); return h < 1 ? "agora" : h < 24 ? `${h}h atrás` : `${Math.floor(h / 24)}d atrás`; };
const domain = (url: string | null) => { try { return new URL(url || "").hostname.replace(/^www\./, ""); } catch { return "news.ycombinator.com"; } };
const clean = (value: string | null) => value ? value.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim() : "";

export default function Home() {
  const [period, setPeriod] = useState("7");
  const [metric, setMetric] = useState<"points" | "comments">("points");
  const [portion, setPortion] = useState(5);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Story | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [articleError, setArticleError] = useState("");
  const [tab, setTab] = useState<"article" | "comments">("article");
  const [dark, setDark] = useState(true);
  const [visible, setVisible] = useState(30);
  const [refresh, setRefresh] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => { const saved = localStorage.getItem("hn-lente-theme"); if (saved) setDark(saved === "dark"); }, []);
  useEffect(() => { document.documentElement.dataset.theme = dark ? "dark" : "light"; localStorage.setItem("hn-lente-theme", dark ? "dark" : "light"); }, [dark]);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError(""); setVisible(30); setProgress(0);
    const days = Number(period);
    const end = Math.floor(Date.now() / 300000) * 300;
    const ranges = Array.from({ length: days }, (_, i) => ({ from: end - (i + 1) * 86400, to: end - i * 86400 }));
    const run = async () => {
      const all: Story[] = [];
      for (let i = 0; i < ranges.length; i += 6) {
        const batch = await Promise.all(ranges.slice(i, i + 6).map(async ({ from, to }) => {
          const response = await fetch(`${API_BASE}/api/stories?from=${from}&to=${to}${refresh ? `&refresh=${refresh}` : ""}`, { signal: controller.signal });
          if (!response.ok) throw new Error("Não foi possível carregar todas as notícias deste período.");
          return (await response.json() as { stories: Story[] }).stories;
        }));
        all.push(...batch.flat());
        if (!controller.signal.aborted) setProgress(Math.min(i + 6, days));
      }
      if (!controller.signal.aborted) setStories([...new Map(all.map(s => [s.id, s])).values()]);
    };
    run().catch(e => { if (e.name !== "AbortError") setError(e.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [period, refresh]);
  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController(); setItem(null); setArticle(null); setArticleError(""); setTab("article");
    fetch(`${API_BASE}/api/item/${selected.id}`, { signal: controller.signal }).then(r => r.json() as Promise<Item>).then(setItem).catch(() => {});
    if (selected.url) fetch(`${API_BASE}/api/article?id=${selected.id}`, { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error("Este site não disponibiliza o texto para leitura aqui."); return r.json() as Promise<Article>; })
      .then(setArticle).catch(e => { if (e.name !== "AbortError") setArticleError(e.message); });
    return () => controller.abort();
  }, [selected]);

  const sorted = useMemo(() => [...stories].sort((a, b) => b[metric] - a[metric] || b.points - a.points || b.id - a.id), [stories, metric]);
  const filtered = sorted.slice(0, Math.max(1, Math.ceil(sorted.length * portion / 100)));
  const selectedRank = selected ? sorted.findIndex(x => x.id === selected.id) + 1 : 0;

  return <div className="site-shell">
    <header className="topbar"><div className="top-inner"><button className="brand" onClick={() => setSelected(null)} aria-label="Página inicial HN Lente"><span className="brand-mark">Y<span>.</span></span><span className="brand-name">lente<span className="brand-by">/ HACKER NEWS</span></span></button><div className="top-actions"><span className="source-label">Um jeito novo de ler o HN</span><button className="icon-button" onClick={() => setDark(!dark)} aria-label={dark ? "Ativar modo claro" : "Ativar modo escuro"}>{dark ? <Sun size={19}/> : <Moon size={19}/>}</button></div></div></header>
    <main className="main-layout"><section className="feed-area">
      <div className="intro"><div className="eyebrow"><span className="pulse-dot"/> ATUALIZAÇÃO FREQUENTE <span className="eyebrow-divider">/</span> HACKER NEWS</div><h1>O que vale<br/><em>a leitura.</em></h1><p>As histórias mais votadas e discutidas, no seu ritmo.</p></div>
      <div className="filter-panel"><div className="filter-row"><div className="filter-group"><span className="filter-label">PERÍODO</span><div className="segmented">{periods.map(p => <button key={p.value} className={period === p.value ? "active" : ""} onClick={() => setPeriod(p.value)}>{p.label}</button>)}</div></div><div className="filter-group"><span className="filter-label">CLASSIFICAR POR</span><div className="segmented"><button className={metric === "points" ? "active" : ""} onClick={() => setMetric("points")}>Votos</button><button className={metric === "comments" ? "active" : ""} onClick={() => setMetric("comments")}>Comentários</button></div></div></div><div className="filter-bottom"><div className="percent-controls"><span className="filter-label">MOSTRAR O TOP</span><div className="percent-buttons">{portions.map(p => <button key={p} className={portion === p ? "active" : ""} onClick={() => { setPortion(p); setVisible(30); }}>{p}%</button>)}</div></div><span className="filter-note">das notícias publicadas no período</span></div></div>
      <div className="results-head"><div><span className="section-kicker">SELEÇÃO</span><h2>Na sua lente <span className="result-count">{!loading && !error ? filtered.length.toLocaleString("pt-BR") : ""}</span></h2></div><button className="refresh-button" onClick={() => setRefresh(x => x + 1)}><RotateCw size={16}/><span>Atualizar</span></button></div>
      {loading && <div className="status-card"><div className="loading-orbit"/><strong>Buscando histórias...</strong><span>Analisando {progress} de {period} dias. O percentual será calculado sobre o período completo.</span></div>}
      {error && <div className="status-card"><strong>Não foi possível carregar as notícias.</strong><span>{error}</span><button onClick={() => setRefresh(x => x + 1)}>Tentar novamente</button></div>}
      {!loading && !error && <><div className="story-list">{filtered.slice(0, visible).map((story, index) => <button className={`story-row ${selected?.id === story.id ? "selected" : ""}`} key={story.id} onClick={() => setSelected(story)}><span className="story-rank">{String(index + 1).padStart(2, "0")}</span><span className="story-main"><span className="story-title">{clean(story.title)}</span><span className="story-meta"><span>{domain(story.url)}</span><span className="meta-dot"/><span>{relative(story.createdAt)}</span><span className="meta-dot"/><span>por {story.author}</span></span></span><span className="story-stats"><span className="stat"><TrendingUp size={15}/>{story.points}</span><span className="stat"><MessageCircle size={15}/>{story.comments}</span></span><ChevronRight className="row-arrow" size={18}/></button>)}</div>{filtered.length > visible && <button className="more-button" onClick={() => setVisible(v => v + 30)}>Mostrar mais histórias <ChevronDown size={16}/></button>}{filtered.length === 0 && <div className="status-card">Nenhuma notícia encontrada neste período.</div>}</>}
      <footer className="footer">Dados do <a href="https://news.ycombinator.com/" target="_blank" rel="noopener noreferrer">Hacker News</a> · Leitura independente</footer>
    </section><aside className="side-note"><div className="side-note-inner"><span className="side-vertical">HISTÓRIAS DO HACKER NEWS</span><div><div className="side-number">{portion}<span>%</span></div><p>Você está vendo o topo das histórias dos últimos {period === "1" ? "24 horas" : period + " dias"}, ordenadas por {metric === "points" ? "votos" : "comentários"}.</p><span className="side-rule"/><span className="side-caption">ENCONTRE O QUE IMPORTA.</span></div></div></aside></main>
    {selected && <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setSelected(null); }}><section className="reader" role="dialog" aria-modal="true" aria-label={clean(selected.title)}><div className="reader-top"><button className="back-button" onClick={() => setSelected(null)}><ArrowLeft size={18}/> Voltar às histórias</button><span className="reader-rank">#{selectedRank} NO TOP {portion}%</span></div><div className="reader-heading"><span className="reader-domain">{domain(selected.url)}</span><h2>{clean(selected.title)}</h2><div className="reader-meta"><span><TrendingUp size={15}/> {selected.points} votos</span><span><MessageCircle size={15}/> {selected.comments} comentários</span><span><Clock3 size={15}/> {relative(selected.createdAt)}</span></div>{selected.url && <a className="original-link" href={selected.url} target="_blank" rel="noopener noreferrer">Abrir notícia original <ArrowUpRight size={16}/></a>}</div><div className="reader-tabs"><button className={tab === "article" ? "active" : ""} onClick={() => setTab("article")}>Artigo</button><button className={tab === "comments" ? "active" : ""} onClick={() => setTab("comments")}>Comentários <span>{selected.comments}</span></button></div><div className="reader-scroll">{tab === "article" ? <div className="article-pane">{selected.text && <div className="hn-post prose" dangerouslySetInnerHTML={{ __html: selected.text }}/ >}{selected.url ? article ? <><div className="article-source">LEITURA DO ARTIGO · {article.siteName || domain(selected.url)}</div><div className="prose article-content" dangerouslySetInnerHTML={{ __html: article.content }}/></> : articleError ? <div className="reader-empty"><strong>Este artigo não pôde ser exibido aqui.</strong><p>Você pode ler a publicação no site de origem e voltar aos comentários nesta janela.</p><a href={selected.url} target="_blank" rel="noopener noreferrer">Abrir notícia original <ExternalLink size={15}/></a></div> : <div className="reader-empty">Preparando o modo de leitura...</div> : !selected.text && <div className="reader-empty">Esta publicação não contém um artigo externo.</div>}</div> : <div className="comments-pane"><div className="comments-heading"><h3>Discussão</h3><a href={`https://news.ycombinator.com/item?id=${selected.id}`} target="_blank" rel="noopener noreferrer">Ver no Hacker News <ArrowUpRight size={15}/></a></div>{!item ? <div className="reader-empty">Carregando comentários...</div> : item.children?.length ? item.children.map(c => <CommentNode key={c.id} comment={c} depth={0}/>) : <div className="reader-empty">Ainda não há comentários nesta notícia.</div>}</div>}</div></section></div>}
  </div>;
}

function CommentNode({ comment, depth }: { comment: Comment; depth: number }) {
  const [collapsed, setCollapsed] = useState(false);
  if (!comment.text && !comment.children?.length) return null;
  return <div className={`comment depth-${Math.min(depth, 3)}`}><div className="comment-head"><button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expandir respostas" : "Recolher respostas"}>{collapsed ? <ChevronRight size={15}/> : <ChevronDown size={15}/>}<strong>{comment.author || "[removido]"}</strong></button><span>{relative(comment.created_at)}</span><a href={`https://news.ycombinator.com/item?id=${comment.id}`} target="_blank" rel="noopener noreferrer" aria-label="Abrir comentário no Hacker News"><ArrowUpRight size={14}/></a></div>{!collapsed && <><div className="comment-body prose" dangerouslySetInnerHTML={{ __html: comment.text || "" }}/>{comment.children?.map(child => <CommentNode key={child.id} comment={child} depth={depth + 1}/>)}</>}</div>;
}
