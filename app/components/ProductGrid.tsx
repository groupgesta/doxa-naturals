"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { LOW_STOCK, type Product } from "../data/products";
import { useProducts } from "../lib/store";
import { useCart } from "./CartProvider";

export default function ProductGrid() {
  const products = useProducts();
  const { add, unit, fmt } = useCart();
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = products.find((p) => p.id === openId);

  if (products.length === 0) {
    return (
      <p className="grid-empty">
        New products are on their way. Message me on WhatsApp for what is
        available.
      </p>
    );
  }

  return (
    <>
      <div className="grid">
        {products.map((p, i) => {
          const soldOut = p.stock <= 0;
          const open = () => setOpenId(p.id);
          return (
            <article
              className="product"
              key={p.id}
              data-reveal
              style={{ "--d": `${i * 90}ms` } as React.CSSProperties}
            >
              <div
                className={`image clickable${soldOut ? " sold-out" : ""}`}
                onClick={open}
              >
                {p.image ? (
                  <Image
                    src={p.image}
                    alt={`${p.name}, ${p.size}`}
                    fill
                    sizes="(max-width: 560px) 100vw, 300px"
                  />
                ) : (
                  <span className="no-photo">Photo coming soon</span>
                )}
                {soldOut && <span className="badge">Sold out</span>}
                {!soldOut && p.stock <= LOW_STOCK && (
                  <span className="badge low">Only {p.stock} left</span>
                )}
              </div>
              <h3>
                <button
                  type="button"
                  className="product-open"
                  onClick={open}
                  aria-haspopup="dialog"
                >
                  {p.name}
                </button>
              </h3>
              <p className="clickable" onClick={open}>
                {p.description}
              </p>
              <div className="buy-row">
                <strong>{fmt(unit(p))}</strong>
                <button
                  onClick={() => add(p.id)}
                  disabled={soldOut}
                  aria-label={
                    soldOut
                      ? `${p.name} is sold out`
                      : `Add ${p.name} to bag`
                  }
                >
                  {soldOut ? "Sold out" : "+ Add to bag"}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {opened && (
        <ProductDialog
          key={opened.id}
          product={opened}
          price={fmt(unit(opened))}
          onAdd={() => add(opened.id)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  );
}

function ProductDialog({
  product: p,
  price,
  onAdd,
  onClose,
}: {
  product: Product;
  price: string;
  onAdd: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const soldOut = p.stock <= 0;

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="pdialog"
      aria-label={p.name}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
    >
      <button
        type="button"
        className="pdialog-x"
        aria-label="Close"
        onClick={() => ref.current?.close()}
      >
        ×
      </button>
      <div className="pdialog-image">
        {p.image ? (
          <Image
            src={p.image}
            alt={`${p.name}, ${p.size}`}
            fill
            sizes="(max-width: 700px) 100vw, 420px"
          />
        ) : (
          <span className="no-photo">Photo coming soon</span>
        )}
      </div>
      <div className="pdialog-body">
        <h3>{p.name}</h3>
        {p.size && <div className="pdialog-size">{p.size}</div>}
        <p>{p.description}</p>
        <div className="buy-row">
          <strong>{price}</strong>
          <button
            onClick={onAdd}
            disabled={soldOut}
            aria-label={
              soldOut ? `${p.name} is sold out` : `Add ${p.name} to bag`
            }
          >
            {soldOut ? "Sold out" : "+ Add to bag"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
