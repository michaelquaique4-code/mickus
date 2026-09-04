ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS user_id uuid;
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON public.orders (user_id);
CREATE INDEX IF NOT EXISTS orders_email_idx ON public.orders (lower(email));

CREATE POLICY "orders_customer_read" ON public.orders
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE POLICY "order_items_customer_read" ON public.order_items
FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.orders o
  WHERE o.id = order_items.order_id
    AND (o.user_id = auth.uid() OR lower(o.email) = lower(coalesce(auth.jwt() ->> 'email', '')))
));

CREATE TABLE IF NOT EXISTS public.marketing_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  email text NOT NULL,
  phone text,
  full_name text,
  source text NOT NULL DEFAULT 'signup',
  is_subscribed boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS marketing_subscribers_email_key ON public.marketing_subscribers (lower(email));

GRANT SELECT, INSERT, UPDATE ON public.marketing_subscribers TO authenticated;
GRANT ALL ON public.marketing_subscribers TO service_role;

ALTER TABLE public.marketing_subscribers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "marketing_staff_read" ON public.marketing_subscribers
FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));

CREATE POLICY "marketing_self_read" ON public.marketing_subscribers
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE POLICY "marketing_self_upsert" ON public.marketing_subscribers
FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE POLICY "marketing_self_update" ON public.marketing_subscribers
FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')))
WITH CHECK (user_id = auth.uid() OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

CREATE TRIGGER marketing_subscribers_touch BEFORE UPDATE ON public.marketing_subscribers
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();