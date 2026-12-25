-- 001_add_payment_order_id.sql
-- Collegamento persistente tra prenotazione e ordine PayPal

BEGIN;

-- 1. Aggiunge la colonna senza modificare le prenotazioni esistenti
ALTER TABLE public.reservations
ADD COLUMN IF NOT EXISTS payment_order_id INTEGER;

-- 2. Collega le prenotazioni agli ordini PayPal esistenti
UPDATE public.reservations r
SET payment_order_id = p.id
FROM public.payment_orders p
WHERE p.reservation_id = r.id
  AND r.payment_order_id IS NULL;

-- 3. Impedisce che un ordine sia associato a più prenotazioni
CREATE UNIQUE INDEX IF NOT EXISTS
reservations_payment_order_id_unique
ON public.reservations (payment_order_id)
WHERE payment_order_id IS NOT NULL;

-- 4. Aggiunge la chiave esterna solo se non esiste
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'reservations_payment_order_id_fkey'
      AND conrelid = 'public.reservations'::regclass
  ) THEN
    ALTER TABLE public.reservations
    ADD CONSTRAINT reservations_payment_order_id_fkey
    FOREIGN KEY (payment_order_id)
    REFERENCES public.payment_orders(id);
  END IF;
END
$$;
COMMIT;