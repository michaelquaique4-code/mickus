CREATE TABLE public.series (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  tagline text,
  hero_image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.series TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.series TO authenticated;
GRANT ALL ON public.series TO service_role;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;
CREATE POLICY series_public_read ON public.series FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY series_staff_read ON public.series FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
CREATE POLICY series_staff_insert ON public.series FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY series_staff_update ON public.series FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY series_admin_delete ON public.series FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id uuid NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  spec_sheet jsonb NOT NULL DEFAULT '[]'::jsonb,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (series_id, slug)
);
GRANT SELECT ON public.devices TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.devices TO authenticated;
GRANT ALL ON public.devices TO service_role;
ALTER TABLE public.devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY devices_public_read ON public.devices FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY devices_staff_read ON public.devices FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
CREATE POLICY devices_staff_insert ON public.devices FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY devices_staff_update ON public.devices FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY devices_admin_delete ON public.devices FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'::app_role));

CREATE TABLE public.variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  condition text NOT NULL DEFAULT 'new' CHECK (condition IN ('new','used')),
  model_variant text,
  storage_label text,
  storage_gb integer,
  sim_type text CHECK (sim_type IN ('physical','esim')),
  price_ghs numeric NOT NULL CHECK (price_ghs >= 0),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  sku text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX variants_device_idx ON public.variants(device_id);
GRANT SELECT ON public.variants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.variants TO authenticated;
GRANT ALL ON public.variants TO service_role;
ALTER TABLE public.variants ENABLE ROW LEVEL SECURITY;
CREATE POLICY variants_public_read ON public.variants FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY variants_staff_read ON public.variants FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
CREATE POLICY variants_staff_insert ON public.variants FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY variants_staff_update ON public.variants FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY variants_staff_delete ON public.variants FOR DELETE TO authenticated USING (private.is_staff(auth.uid()));

CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid NOT NULL REFERENCES public.devices(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.variants(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  alt_text text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_device_idx ON public.product_images(device_id);
GRANT SELECT ON public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_images TO authenticated;
GRANT ALL ON public.product_images TO service_role;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY product_images_public_read ON public.product_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY product_images_staff_insert ON public.product_images FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY product_images_staff_update ON public.product_images FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
CREATE POLICY product_images_staff_delete ON public.product_images FOR DELETE TO authenticated USING (private.is_staff(auth.uid()));

CREATE SEQUENCE IF NOT EXISTS public.order_number_seq;
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE DEFAULT ('MT-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.order_number_seq')::text, 5, '0')),
  customer_name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  address text NOT NULL,
  city text,
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','dispatched','delivered','cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid','paid','failed','refunded')),
  paystack_reference text UNIQUE,
  total_ghs numeric NOT NULL DEFAULT 0,
  stock_applied boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_staff_read ON public.orders FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
CREATE POLICY orders_staff_update ON public.orders FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.variants(id) ON DELETE SET NULL,
  device_name text NOT NULL,
  options_label text,
  image_url text,
  quantity integer NOT NULL CHECK (quantity > 0),
  price_at_purchase numeric NOT NULL CHECK (price_at_purchase >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_items_order_idx ON public.order_items(order_id);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY order_items_staff_read ON public.order_items FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER series_touch BEFORE UPDATE ON public.series FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER devices_touch BEFORE UPDATE ON public.devices FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER variants_touch BEFORE UPDATE ON public.variants FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER orders_touch BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.apply_order_stock(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  already boolean;
BEGIN
  SELECT stock_applied INTO already FROM public.orders WHERE id = _order_id FOR UPDATE;
  IF already IS NULL OR already THEN
    RETURN;
  END IF;
  UPDATE public.variants v
    SET stock_quantity = GREATEST(0, v.stock_quantity - oi.quantity)
    FROM public.order_items oi
    WHERE oi.order_id = _order_id AND oi.variant_id = v.id;
  UPDATE public.orders SET stock_applied = true WHERE id = _order_id;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_order_stock(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_order_stock(uuid) TO service_role;