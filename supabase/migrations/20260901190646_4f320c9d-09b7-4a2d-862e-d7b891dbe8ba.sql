ALTER TABLE public.devices ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'live' CHECK (status IN ('live','draft'));
ALTER TABLE public.devices ADD COLUMN IF NOT EXISTS background_color text;
ALTER TABLE public.variants ADD COLUMN IF NOT EXISTS low_stock_threshold integer;
ALTER TABLE public.variants ADD COLUMN IF NOT EXISTS min_order integer;
ALTER TABLE public.variants ADD COLUMN IF NOT EXISTS max_order integer;
ALTER TABLE public.variants ADD COLUMN IF NOT EXISTS unlimited_stock boolean NOT NULL DEFAULT false;

CREATE TABLE public.product_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  name text NOT NULL,
  values jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.product_options TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_options TO authenticated;
GRANT ALL ON public.product_options TO service_role;
ALTER TABLE public.product_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "product_options public read" ON public.product_options FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "product_options staff write" ON public.product_options FOR ALL TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE TABLE public.discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid REFERENCES public.devices(id) ON DELETE CASCADE,
  code text NOT NULL,
  discount_type text NOT NULL DEFAULT 'fixed' CHECK (discount_type IN ('fixed','percentage')),
  discount_value numeric NOT NULL DEFAULT 0,
  min_order_amount numeric,
  max_use_per_customer integer,
  max_claims integer,
  starts_at timestamptz,
  ends_at timestamptz,
  usage_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (device_id, code)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.discount_codes TO authenticated;
GRANT ALL ON public.discount_codes TO service_role;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "discount_codes staff all" ON public.discount_codes FOR ALL TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE TABLE public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  fee_ghs numeric NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.delivery_zones TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_zones TO authenticated;
GRANT ALL ON public.delivery_zones TO service_role;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "delivery_zones public read" ON public.delivery_zones FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY "delivery_zones staff write" ON public.delivery_zones FOR ALL TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE TABLE public.product_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid NOT NULL UNIQUE REFERENCES public.devices(id) ON DELETE CASCADE,
  delivery_address_mode text NOT NULL DEFAULT 'required' CHECK (delivery_address_mode IN ('disabled','optional','required')),
  delivery_note_mode text NOT NULL DEFAULT 'optional' CHECK (delivery_note_mode IN ('disabled','optional','required')),
  redirect_url text,
  success_message text,
  notification_emails jsonb NOT NULL DEFAULT '[]'::jsonb,
  split_mode text NOT NULL DEFAULT 'none' CHECK (split_mode IN ('none','percentage','fixed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_settings TO authenticated;
GRANT ALL ON public.product_settings TO service_role;
ALTER TABLE public.product_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "product_settings staff all" ON public.product_settings FOR ALL TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE TRIGGER touch_product_options BEFORE UPDATE ON public.product_options FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_discount_codes BEFORE UPDATE ON public.discount_codes FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_delivery_zones BEFORE UPDATE ON public.delivery_zones FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER touch_product_settings BEFORE UPDATE ON public.product_settings FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

INSERT INTO public.delivery_zones (name, fee_ghs, sort_order) VALUES
  ('Within Greater Accra', 60, 0),
  ('Outside Accra', 100, 1);