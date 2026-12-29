"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DANCES, DANCE_SYSTEMS } from "@/lib/music/catalog";

interface DancePickerProps {
  value: string;
  noneValue: string;
  noneLabel: string;
  wide?: boolean;
  onChange: (id: string) => void;
}

export function DancePicker({ value, noneValue, noneLabel, wide = false, onChange }: DancePickerProps) {
  const current = DANCES.find((d) => d.id === value);
  const [category, setCategory] = useState(current?.system ?? DANCE_SYSTEMS[0].id);
  const list = DANCES.filter((d) => d.system === category);

  if (wide) {
    return (
      <div className="flex flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="舞步分類">
          {DANCE_SYSTEMS.map((s) => (
            <Button key={s.id} size="sm" variant={s.id === category ? "secondary" : "ghost"} aria-pressed={s.id === category} onClick={() => setCategory(s.id as typeof category)}>
              {s.name}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="舞步節奏">
          <Button size="sm" variant={value === noneValue ? "default" : "outline"} aria-pressed={value === noneValue} onClick={() => onChange(noneValue)}>
            不加
          </Button>
          {list.map((d) => (
            <Button key={d.id} size="sm" variant={d.id === value ? "default" : "outline"} aria-pressed={d.id === value} onClick={() => onChange(d.id)}>
              {d.id}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <Select value={category} onValueChange={(v) => setCategory(v as typeof category)}>
        <SelectTrigger className="w-full" aria-label="選擇舞步分類"><SelectValue /></SelectTrigger>
        <SelectContent className="max-h-72">
          {DANCE_SYSTEMS.map((s) => (
            <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={current?.system === category || value === noneValue ? value : ""} onValueChange={onChange}>
        <SelectTrigger className="w-full" aria-label="選擇舞步節奏"><SelectValue placeholder="選擇舞步節奏" /></SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={noneValue}>{noneLabel}</SelectItem>
          {list.map((d) => (
            <SelectItem key={d.id} value={d.id}>{d.id}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
