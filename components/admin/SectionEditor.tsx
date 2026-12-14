"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { resetContent, saveContent, type SaveResult } from "@/lib/actions/admin/content";
import type { Field, Item, Section } from "@/lib/content/editable";

type Props = Pick<Section, "fields" | "itemTitle" | "list"> & { sectionKey: string; initialItems: Item[] };
type Row = { id: number; item: Item };

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: Item[string];
  onChange: (v: Item[string]) => void;
}) {
  if (field.type === "checkbox") {
    return (
      <label className="flex! items-center">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        {field.label}
      </label>
    );
  }
  const text = value === null || value === undefined ? "" : String(value);
  return (
    <label>
      {field.label}
      {field.type === "textarea" ? (
        <textarea value={text} onChange={(e) => onChange(e.target.value)} />
      ) : field.type === "price" ? (
        <input
          type="number"
          min={1}
          step={1}
          value={text}
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
      ) : (
        <input value={text} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

/** One form for every website section: a card per record, built from the section's field list. */
export function SectionEditor({ sectionKey, fields, itemTitle, list, initialItems }: Props) {
  const [rows, setRows] = useState<Row[]>(() => initialItems.map((item, id) => ({ id, item })));
  const nextId = useRef(initialItems.length);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const change = (next: Row[]) => {
    setRows(next);
    setStatus(null);
  };
  const set = (id: number, name: string, value: Item[string]) =>
    change(rows.map((row) => (row.id === id ? { id, item: { ...row.item, [name]: value } } : row)));
  const move = (from: number, to: number) => {
    const next = [...rows];
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  };
  const add = () => {
    const blank = Object.fromEntries(fields.map((f) => [f.name, f.type === "checkbox" ? false : ""]));
    change([...rows, { id: nextId.current++, item: blank }]);
  };

  const apply = (result: SaveResult, message: string) => {
    if (!result.ok) return setStatus(result);
    setRows(result.items.map((item) => ({ id: nextId.current++, item })));
    setStatus({ ok: true, message });
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    const items = rows.map((row) => row.item);
    startTransition(async () => apply(await saveContent(sectionKey, items), "Saved. The website is updated."));
  };
  const reset = () => {
    if (!window.confirm("Replace this section with the original website text?")) return;
    startTransition(async () => apply(await resetContent(sectionKey), "Original text restored."));
  };

  return (
    <form onSubmit={save} noValidate>
      {rows.map(({ id, item }, index) => (
        <fieldset key={id} className="admin-panel grid gap-4">
          <legend className="px-2 text-sm text-gold-bright">
            {(itemTitle && item[itemTitle]) || (rows.length > 1 ? `Item ${index + 1}` : "Text")}
          </legend>
          {fields.map((field) => (
            <FieldInput
              key={field.name}
              field={field}
              value={item[field.name] ?? null}
              onChange={(value) => set(id, field.name, value)}
            />
          ))}
          {list && (
            <div className="admin-actions">
              <button
                type="button"
                className="admin-button"
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                Move up
              </button>
              <button
                type="button"
                className="admin-button"
                disabled={index === rows.length - 1}
                onClick={() => move(index, index + 1)}
              >
                Move down
              </button>
              <button
                type="button"
                className="admin-button"
                disabled={rows.length <= list.min}
                onClick={() => change(rows.filter((row) => row.id !== id))}
              >
                Remove
              </button>
            </div>
          )}
        </fieldset>
      ))}

      <div className="admin-actions">
        <button type="submit" className="admin-button admin-button-primary" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        {list && (
          <button type="button" className="admin-button" disabled={rows.length >= list.max} onClick={add}>
            Add item
          </button>
        )}
        <button type="button" className="admin-button" disabled={pending} onClick={reset}>
          Restore original text
        </button>
        {status && (
          <span role={status.ok ? "status" : "alert"} className="text-sm text-gold-bright">
            {status.message}
          </span>
        )}
      </div>
    </form>
  );
}
