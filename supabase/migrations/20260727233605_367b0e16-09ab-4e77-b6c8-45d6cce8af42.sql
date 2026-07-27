-- ============ ROLES ============
CREATE TYPE public.app_role AS ENUM ('admin', 'staff');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','staff'))
$$;

CREATE POLICY "user_roles_select_own" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "user_roles_admin_all" ON public.user_roles FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ DEVICE REGISTRY ============
CREATE TABLE public.device_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand TEXT NOT NULL,
  family TEXT NOT NULL,
  model_name TEXT NOT NULL,
  release_date DATE NOT NULL,
  original_msrp_usd NUMERIC(10,2) NOT NULL DEFAULT 0,
  storage_options JSONB NOT NULL DEFAULT '[]'::jsonb,
  colors JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (brand, model_name)
);
GRANT SELECT ON public.device_models TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.device_models TO authenticated;
GRANT ALL ON public.device_models TO service_role;
ALTER TABLE public.device_models ENABLE ROW LEVEL SECURITY;
CREATE POLICY "device_models_public_read_active" ON public.device_models FOR SELECT TO anon, authenticated USING (is_active = true);
CREATE POLICY "device_models_staff_read" ON public.device_models FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "device_models_staff_write" ON public.device_models FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "device_models_staff_update" ON public.device_models FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "device_models_admin_delete" ON public.device_models FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ MARKET VALUES ============
CREATE TABLE public.market_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_model_id UUID NOT NULL REFERENCES public.device_models(id) ON DELETE CASCADE,
  storage_gb INTEGER NOT NULL,
  apple_benchmark_usd NUMERIC(10,2),
  apple_benchmark_captured_at TIMESTAMPTZ,
  ghana_market_value_ghs NUMERIC(12,2) NOT NULL,
  ghana_market_source TEXT,
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_market_values_lookup ON public.market_values (device_model_id, storage_gb, effective_date DESC);
GRANT SELECT, INSERT ON public.market_values TO authenticated;
GRANT ALL ON public.market_values TO service_role;
ALTER TABLE public.market_values ENABLE ROW LEVEL SECURITY;
CREATE POLICY "market_values_staff_read" ON public.market_values FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "market_values_staff_insert" ON public.market_values FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));

-- ============ BUSINESS RULES ============
CREATE TABLE public.business_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_label TEXT NOT NULL,
  margin_by_age_tier JSONB NOT NULL,
  condition_deductions JSONB NOT NULL,
  storage_uplift JSONB NOT NULL,
  battery_degradation_curve JSONB NOT NULL,
  warranty_reserve_pct NUMERIC(6,4) NOT NULL DEFAULT 0.02,
  target_roi_pct NUMERIC(6,4) NOT NULL DEFAULT 0.20,
  inventory_adjustment_pct NUMERIC(6,4) NOT NULL DEFAULT 0.015,
  cash_out_rate NUMERIC(6,4) NOT NULL DEFAULT 0.90,
  store_credit_rate NUMERIC(6,4) NOT NULL DEFAULT 1.00,
  is_active BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.business_rules TO authenticated;
GRANT ALL ON public.business_rules TO service_role;
ALTER TABLE public.business_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "business_rules_staff_read" ON public.business_rules FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "business_rules_admin_insert" ON public.business_rules FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "business_rules_admin_update" ON public.business_rules FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ REPAIR COSTS ============
CREATE TABLE public.repair_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_model_id UUID NOT NULL REFERENCES public.device_models(id) ON DELETE CASCADE,
  repair_type TEXT NOT NULL,
  cost_ghs NUMERIC(12,2) NOT NULL,
  cost_usd NUMERIC(10,2),
  vendor TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (device_model_id, repair_type)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.repair_costs TO authenticated;
GRANT ALL ON public.repair_costs TO service_role;
ALTER TABLE public.repair_costs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "repair_costs_staff_read" ON public.repair_costs FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "repair_costs_staff_write" ON public.repair_costs FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "repair_costs_staff_update" ON public.repair_costs FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "repair_costs_staff_delete" ON public.repair_costs FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));

-- ============ CONDITION OPTIONS ============
CREATE TABLE public.condition_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  label_customer_facing TEXT NOT NULL,
  helper_text TEXT,
  category TEXT NOT NULL,
  group_key TEXT NOT NULL,
  internal_deduction_type TEXT NOT NULL,
  internal_deduction_value NUMERIC(10,4) NOT NULL DEFAULT 0,
  repair_type TEXT,
  applies_to_condition_engine BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true
);
GRANT SELECT, INSERT, UPDATE ON public.condition_options TO authenticated;
GRANT ALL ON public.condition_options TO service_role;
ALTER TABLE public.condition_options ENABLE ROW LEVEL SECURITY;
CREATE POLICY "condition_options_staff_read" ON public.condition_options FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "condition_options_staff_write" ON public.condition_options FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "condition_options_staff_update" ON public.condition_options FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

-- Public-safe projection of the checklist (no internal deduction data)
CREATE VIEW public.condition_options_public
WITH (security_invoker = off) AS
  SELECT id, code, label_customer_facing, helper_text, category, group_key, sort_order
  FROM public.condition_options
  WHERE is_active = true;
GRANT SELECT ON public.condition_options_public TO anon, authenticated;

-- ============ EXCHANGE RATES ============
CREATE TABLE public.exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usd_to_ghs NUMERIC(12,4) NOT NULL,
  source TEXT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.exchange_rates TO authenticated;
GRANT ALL ON public.exchange_rates TO service_role;
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "exchange_rates_staff_read" ON public.exchange_rates FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "exchange_rates_staff_insert" ON public.exchange_rates FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));

-- ============ QUOTES ============
CREATE SEQUENCE public.quote_number_seq START 1042;

CREATE TABLE public.quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_number TEXT NOT NULL UNIQUE DEFAULT ('MT-' || to_char(now(), 'YY') || '-' || lpad(nextval('public.quote_number_seq')::text, 5, '0')),
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT,
  customer_phone TEXT,
  customer_whatsapp TEXT,
  devices JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_new_device_id UUID REFERENCES public.device_models(id) ON DELETE SET NULL,
  target_new_device_label TEXT,
  target_new_device_price_ghs NUMERIC(12,2),
  payout_mode TEXT NOT NULL DEFAULT 'store_credit',
  market_value_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  business_rules_version UUID REFERENCES public.business_rules(id) ON DELETE SET NULL,
  exchange_rate_id UUID REFERENCES public.exchange_rates(id) ON DELETE SET NULL,
  usd_to_ghs NUMERIC(12,4) NOT NULL DEFAULT 0,
  calculated_offer_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  calculated_offer_ghs NUMERIC(12,2) NOT NULL DEFAULT 0,
  published_customer_price_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  published_customer_price_ghs NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_quotes_created ON public.quotes (created_at DESC);
GRANT SELECT, UPDATE ON public.quotes TO authenticated;
GRANT ALL ON public.quotes TO service_role;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "quotes_staff_read" ON public.quotes FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "quotes_staff_update_status" ON public.quotes FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE TABLE public.trade_in_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  device_model_id UUID REFERENCES public.device_models(id) ON DELETE SET NULL,
  device_label TEXT NOT NULL,
  storage_gb INTEGER,
  color TEXT,
  condition_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  reported_battery_health_pct INTEGER,
  battery_replaced_answer TEXT,
  battery_authenticity_flag TEXT NOT NULL DEFAULT 'unverified',
  authenticity_note TEXT,
  breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
  estimated_value_usd NUMERIC(12,2) NOT NULL DEFAULT 0,
  estimated_value_ghs NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_trade_in_devices_quote ON public.trade_in_devices (quote_id);
GRANT SELECT ON public.trade_in_devices TO authenticated;
GRANT ALL ON public.trade_in_devices TO service_role;
ALTER TABLE public.trade_in_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trade_in_devices_staff_read" ON public.trade_in_devices FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

CREATE TABLE public.manager_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  staff_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  original_offer NUMERIC(12,2) NOT NULL,
  approved_offer NUMERIC(12,2) NOT NULL,
  reason TEXT NOT NULL,
  lost_margin NUMERIC(12,2) NOT NULL DEFAULT 0,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.manager_overrides TO authenticated;
GRANT ALL ON public.manager_overrides TO service_role;
ALTER TABLE public.manager_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "manager_overrides_staff_read" ON public.manager_overrides FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "manager_overrides_staff_insert" ON public.manager_overrides FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));

-- ============ SEED ============
INSERT INTO public.exchange_rates (usd_to_ghs, source) VALUES (12.4000, 'Manual — launch rate');

INSERT INTO public.business_rules (
  version_label, margin_by_age_tier, condition_deductions, storage_uplift, battery_degradation_curve,
  warranty_reserve_pct, target_roi_pct, inventory_adjustment_pct, cash_out_rate, store_credit_rate, is_active
) VALUES (
  'v1 — launch defaults',
  '{"0-1yr":0.08,"1-2yr":0.12,"2-3yr":0.16,"3-4yr":0.20,"4yr+":0.26}'::jsonb,
  '{"sealed":1.0,"excellent":0.90,"good":0.75,"fair":0.55,"faulty":0.25}'::jsonb,
  '{"64":0.0,"128":0.0,"256":0.06,"512":0.13,"1024":0.20}'::jsonb,
  '{"1":[95,100],"2":[88,96],"3":[82,91],"4":[78,87],"5":[70,83]}'::jsonb,
  0.02, 0.20, 0.015, 0.90, 1.00, true
);

INSERT INTO public.device_models (brand, family, model_name, release_date, original_msrp_usd, storage_options, colors) VALUES
('Apple','iPhone','iPhone 11',        '2019-09-20', 699,  '[64,128,256]'::jsonb,      '["Black","White","Red","Purple","Green","Yellow"]'::jsonb),
('Apple','iPhone','iPhone 11 Pro Max','2019-09-20', 1099, '[64,256,512]'::jsonb,      '["Space Grey","Silver","Gold","Midnight Green"]'::jsonb),
('Apple','iPhone','iPhone 12',        '2020-10-23', 799,  '[64,128,256]'::jsonb,      '["Black","White","Red","Green","Blue","Purple"]'::jsonb),
('Apple','iPhone','iPhone 12 Pro Max','2020-11-13', 1099, '[128,256,512]'::jsonb,     '["Graphite","Silver","Gold","Pacific Blue"]'::jsonb),
('Apple','iPhone','iPhone 13',        '2021-09-24', 799,  '[128,256,512]'::jsonb,     '["Midnight","Starlight","Blue","Pink","Green"]'::jsonb),
('Apple','iPhone','iPhone 13 Pro',    '2021-09-24', 999,  '[128,256,512,1024]'::jsonb,'["Graphite","Gold","Silver","Sierra Blue"]'::jsonb),
('Apple','iPhone','iPhone 14',        '2022-09-16', 799,  '[128,256,512]'::jsonb,     '["Midnight","Starlight","Blue","Purple","Yellow"]'::jsonb),
('Apple','iPhone','iPhone 14 Pro Max','2022-09-16', 1099, '[128,256,512,1024]'::jsonb,'["Space Black","Silver","Gold","Deep Purple"]'::jsonb),
('Apple','iPhone','iPhone 15',        '2023-09-22', 799,  '[128,256,512]'::jsonb,     '["Black","Blue","Green","Yellow","Pink"]'::jsonb),
('Apple','iPhone','iPhone 15 Pro Max','2023-09-22', 1199, '[256,512,1024]'::jsonb,    '["Black Titanium","White Titanium","Blue Titanium","Natural Titanium"]'::jsonb),
('Apple','iPhone','iPhone 16',        '2024-09-20', 799,  '[128,256,512]'::jsonb,     '["Black","White","Pink","Teal","Ultramarine"]'::jsonb),
('Apple','iPhone','iPhone 16 Pro Max','2024-09-20', 1199, '[256,512,1024]'::jsonb,    '["Black Titanium","Natural Titanium","White Titanium","Desert Titanium"]'::jsonb),
('Samsung','Galaxy S','Galaxy S21',        '2021-01-29', 799,  '[128,256]'::jsonb,     '["Phantom Grey","Phantom White","Phantom Violet","Phantom Pink"]'::jsonb),
('Samsung','Galaxy S','Galaxy S22 Ultra',  '2022-02-25', 1199, '[128,256,512,1024]'::jsonb,'["Phantom Black","Phantom White","Green","Burgundy"]'::jsonb),
('Samsung','Galaxy S','Galaxy S23',        '2023-02-17', 799,  '[128,256]'::jsonb,     '["Phantom Black","Cream","Green","Lavender"]'::jsonb),
('Samsung','Galaxy S','Galaxy S24 Ultra',  '2024-01-31', 1299, '[256,512,1024]'::jsonb,'["Titanium Black","Titanium Grey","Titanium Violet","Titanium Yellow"]'::jsonb),
('Samsung','Galaxy Z','Galaxy Z Flip 5',   '2023-08-11', 999,  '[256,512]'::jsonb,     '["Mint","Graphite","Cream","Lavender"]'::jsonb);

-- Market values: derived from MSRP with an age-based retention curve, in GHS at 12.40
INSERT INTO public.market_values (device_model_id, storage_gb, apple_benchmark_usd, apple_benchmark_captured_at, ghana_market_value_ghs, ghana_market_source, notes)
SELECT
  dm.id,
  (s.value)::int AS storage_gb,
  round((dm.original_msrp_usd * retention.pct * (1 + storage_bump.pct))::numeric, 2) AS bench_usd,
  now(),
  round((dm.original_msrp_usd * retention.pct * (1 + storage_bump.pct) * 12.40 * 1.06)::numeric, 2) AS ghs,
  'Seeded estimate — edit in the console',
  'Auto-seeded at launch from MSRP retention curve'
FROM public.device_models dm
CROSS JOIN LATERAL jsonb_array_elements_text(dm.storage_options) AS s(value)
CROSS JOIN LATERAL (
  SELECT CASE
    WHEN (CURRENT_DATE - dm.release_date) / 365.0 < 1 THEN 0.80
    WHEN (CURRENT_DATE - dm.release_date) / 365.0 < 2 THEN 0.66
    WHEN (CURRENT_DATE - dm.release_date) / 365.0 < 3 THEN 0.54
    WHEN (CURRENT_DATE - dm.release_date) / 365.0 < 4 THEN 0.44
    WHEN (CURRENT_DATE - dm.release_date) / 365.0 < 5 THEN 0.35
    WHEN (CURRENT_DATE - dm.release_date) / 365.0 < 6 THEN 0.28
    ELSE 0.22 END AS pct
) retention
CROSS JOIN LATERAL (
  SELECT CASE (s.value)::int
    WHEN 256 THEN 0.06 WHEN 512 THEN 0.13 WHEN 1024 THEN 0.20 ELSE 0.0 END AS pct
) storage_bump;

-- Repair costs per model
INSERT INTO public.repair_costs (device_model_id, repair_type, cost_ghs, cost_usd, vendor)
SELECT dm.id, r.repair_type,
  round((dm.original_msrp_usd * r.factor * 12.40)::numeric, 2),
  round((dm.original_msrp_usd * r.factor)::numeric, 2),
  'Accra bench partner'
FROM public.device_models dm
CROSS JOIN (VALUES
  ('screen', 0.18),
  ('battery', 0.055),
  ('back_glass', 0.075),
  ('housing', 0.10),
  ('camera', 0.09),
  ('charging_port', 0.045)
) AS r(repair_type, factor);

INSERT INTO public.condition_options (code, label_customer_facing, helper_text, category, group_key, internal_deduction_type, internal_deduction_value, repair_type, sort_order) VALUES
('looks_new',      'Looks brand new',                        'Barely a mark on it.',                     'cosmetic','looks','grade_floor',   0.95, NULL,            1),
('light_wear',     'Light scuffs or scratches',              'Normal everyday wear.',                    'cosmetic','looks','grade_floor',   0.82, NULL,            2),
('screen_cracked', 'Screen has cracks or deep scratches',    NULL,                                       'cosmetic','looks','repair',        0.00, 'screen',        3),
('back_cracked',   'Back glass is cracked',                  NULL,                                       'cosmetic','looks','repair',        0.00, 'back_glass',    4),
('housing_dented', 'Housing or frame is dented or bent',     NULL,                                       'cosmetic','looks','repair',        0.00, 'housing',       5),
('face_id_broken', 'Face ID or fingerprint is not working',  NULL,                                       'functional','works','percent',     0.12, NULL,            10),
('camera_broken',  'One of the cameras is not working',      NULL,                                       'functional','works','repair',      0.00, 'camera',        11),
('audio_broken',   'Speakers or microphone are not working', NULL,                                       'functional','works','percent',     0.08, NULL,            12),
('port_broken',    'Charging port is not working',           NULL,                                       'functional','works','repair',      0.00, 'charging_port', 13),
('buttons_broken', 'Some buttons are not working',           NULL,                                       'functional','works','percent',     0.05, NULL,            14),
('wireless_broken','Wi-Fi or Bluetooth is not working',      NULL,                                       'functional','works','percent',     0.15, NULL,            15);