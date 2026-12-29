"use client";

import { useEffect } from "react";
import { useI18n } from "@/lib/i18n";

const CJK = /[\u4e00-\u9fff]/;
const KANA = /[\u3040-\u30ff\uac00-\ud7af]/;
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "CODE", "SELECT"]);
const ATTRS = ["placeholder", "title", "aria-label", "alt"] as const;
const BATCH = 40;
const MAX_TRIES = 4;
const UNCHANGED_TRIES = 2;
const DEBOUNCE_MS = 250;

const caches = new Map<string, Map<string, string>>();

function cacheFor(lang: string) {
  let c = caches.get(lang);
  if (!c) {
    c = new Map();
    caches.set(lang, c);
  }
  return c;
}

function toTemplate(text: string) {
  const nums: string[] = [];
  const tpl = text.replace(/\d+(?:\.\d+)?/g, (m) => {
    nums.push(m);
    return `{${nums.length}}`;
  });
  return { tpl, nums };
}

function fromTemplate(tpl: string, nums: string[]) {
  return tpl.replace(/\{(\d+)\}/g, (m, n: string) => nums[Number(n) - 1] ?? m);
}

function skipped(el: Element | null): boolean {
  for (let cur = el; cur; cur = cur.parentElement) {
    if (SKIP_TAGS.has(cur.tagName) || cur.hasAttribute("data-no-translate")) return true;
  }
  return false;
}

type Target = { get: () => string; set: (v: string) => void; node: object; key: string };

export function AutoTranslate() {
  const { lang } = useI18n();

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const originals = new WeakMap<object, string>();
    const outputs = new WeakMap<object, string>();
    const cache = cacheFor(lang);
    const pending = new Map<string, Target[]>();
    const attempts = new Map<string, number>();
    let retryDelay = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const apply = (t: Target, orig: string, nums: string[], translated: string) => {
      const lead = orig.match(/^\s*/)?.[0] ?? "";
      const trail = orig.match(/\s*$/)?.[0] ?? "";
      const out = lead + fromTemplate(translated, nums) + trail;
      outputs.set(t.node, out);
      t.set(out);
    };

    const consider = (t: Target) => {
      const current = t.get();
      if (outputs.get(t.node) === current) return;
      if (!CJK.test(current) || KANA.test(current)) return;
      originals.set(t.node, current);
      const { tpl, nums } = toTemplate(current.trim());
      const hit = cache.get(tpl);
      if (hit !== undefined) {
        apply(t, current, nums, hit);
        return;
      }
      const list = pending.get(tpl) ?? [];
      list.push(t);
      pending.set(tpl, list);
      schedule();
    };

    const schedule = () => {
      if (timer) clearTimeout(timer);
      const wait = Math.max(DEBOUNCE_MS, retryDelay);
      retryDelay = 0;
      timer = setTimeout(flush, wait);
    };

    const flush = async () => {
      const keys = Array.from(pending.keys()).slice(0, BATCH);
      if (keys.length === 0) return;
      const targets = new Map(keys.map((k) => [k, pending.get(k) ?? []]));
      keys.forEach((k) => pending.delete(k));
      try {
        const res = await fetch("/api/ai/translate-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, texts: keys }),
        });
        if (!res.ok) throw new Error("translate failed");
        const { out } = (await res.json()) as { out: string[] };
        if (cancelled) return;
        keys.forEach((k, i) => {
          const translated = out[i] ?? k;
          if (translated === k && requeue(k, targets.get(k) ?? [], UNCHANGED_TRIES)) return;
          cache.set(k, translated);
          for (const t of targets.get(k) ?? []) {
            const orig = originals.get(t.node);
            if (orig === undefined || t.get() !== orig) continue;
            apply(t, orig, toTemplate(orig.trim()).nums, translated);
          }
        });
      } catch {
        if (cancelled) return;
        keys.forEach((k) => {
          if (!requeue(k, targets.get(k) ?? [], MAX_TRIES)) cache.set(k, k);
        });
      }
      if (pending.size > 0 && !cancelled) schedule();
    };

    const requeue = (key: string, list: Target[], limit: number) => {
      const used = (attempts.get(key) ?? 0) + 1;
      attempts.set(key, used);
      if (used >= limit) return false;
      pending.set(key, [...(pending.get(key) ?? []), ...list]);
      retryDelay = Math.min(4000, 600 * used);
      return true;
    };

    const textTarget = (node: Text): Target => ({
      node,
      key: "text",
      get: () => node.nodeValue ?? "",
      set: (v) => {
        node.nodeValue = v;
      },
    });

    const attrTarget = (el: Element, attr: string): Target => ({
      node: { el, attr },
      key: attr,
      get: () => el.getAttribute(attr) ?? "",
      set: (v) => el.setAttribute(attr, v),
    });

    const attrNodes = new WeakMap<Element, Record<string, Target>>();
    const attrTargetFor = (el: Element, attr: string) => {
      const rec = attrNodes.get(el) ?? {};
      attrNodes.set(el, rec);
      rec[attr] ??= attrTarget(el, attr);
      return rec[attr];
    };

    const scan = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        if (!skipped(root.parentElement)) consider(textTarget(root as Text));
        return;
      }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const el = root as Element;
      if (skipped(el)) return;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!skipped(n.parentElement)) consider(textTarget(n as Text));
      }
      const withAttrs = [el, ...Array.from(el.querySelectorAll("[placeholder],[title],[aria-label],[alt]"))];
      for (const e of withAttrs) {
        if (skipped(e)) continue;
        for (const a of ATTRS) if (e.hasAttribute(a)) consider(attrTargetFor(e, a));
      }
    };

    const observer = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "characterData") scan(r.target);
        else if (r.type === "attributes") scan(r.target);
        else r.addedNodes.forEach(scan);
      }
    });

    const restore = () => {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const orig = originals.get(n);
        if (orig !== undefined && outputs.get(n) === n.nodeValue) n.nodeValue = orig;
      }
    };

    if (lang === "zh-TW") return;

    scan(document.body);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS],
    });

    return () => {
      cancelled = true;
      observer.disconnect();
      if (timer) clearTimeout(timer);
      restore();
    };
  }, [lang]);

  return null;
}
