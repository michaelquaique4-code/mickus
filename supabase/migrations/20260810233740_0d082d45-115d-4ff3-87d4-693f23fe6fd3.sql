CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role) $$;

CREATE OR REPLACE FUNCTION private.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role IN ('admin','staff')) $$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_staff(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_staff(uuid) TO authenticated, service_role;

-- business_rules
DROP POLICY IF EXISTS business_rules_admin_insert ON public.business_rules;
CREATE POLICY business_rules_admin_insert ON public.business_rules FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS business_rules_staff_read ON public.business_rules;
CREATE POLICY business_rules_staff_read ON public.business_rules FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS business_rules_admin_update ON public.business_rules;
CREATE POLICY business_rules_admin_update ON public.business_rules FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

-- condition_options
DROP POLICY IF EXISTS condition_options_staff_read ON public.condition_options;
CREATE POLICY condition_options_staff_read ON public.condition_options FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS condition_options_staff_write ON public.condition_options;
CREATE POLICY condition_options_staff_write ON public.condition_options FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS condition_options_staff_update ON public.condition_options;
CREATE POLICY condition_options_staff_update ON public.condition_options FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

-- device_models
DROP POLICY IF EXISTS device_models_staff_write ON public.device_models;
CREATE POLICY device_models_staff_write ON public.device_models FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS device_models_staff_read ON public.device_models;
CREATE POLICY device_models_staff_read ON public.device_models FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS device_models_admin_delete ON public.device_models;
CREATE POLICY device_models_admin_delete ON public.device_models FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS device_models_staff_update ON public.device_models;
CREATE POLICY device_models_staff_update ON public.device_models FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

-- exchange_rates
DROP POLICY IF EXISTS exchange_rates_staff_read ON public.exchange_rates;
CREATE POLICY exchange_rates_staff_read ON public.exchange_rates FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS exchange_rates_staff_insert ON public.exchange_rates;
CREATE POLICY exchange_rates_staff_insert ON public.exchange_rates FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));

-- manager_overrides
DROP POLICY IF EXISTS manager_overrides_staff_read ON public.manager_overrides;
CREATE POLICY manager_overrides_staff_read ON public.manager_overrides FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS manager_overrides_staff_insert ON public.manager_overrides;
CREATE POLICY manager_overrides_staff_insert ON public.manager_overrides FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));

-- market_values
DROP POLICY IF EXISTS market_values_staff_read ON public.market_values;
CREATE POLICY market_values_staff_read ON public.market_values FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS market_values_staff_insert ON public.market_values;
CREATE POLICY market_values_staff_insert ON public.market_values FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));

-- quotes
DROP POLICY IF EXISTS quotes_staff_read ON public.quotes;
CREATE POLICY quotes_staff_read ON public.quotes FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS quotes_staff_update_status ON public.quotes;
CREATE POLICY quotes_staff_update_status ON public.quotes FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));

-- repair_costs
DROP POLICY IF EXISTS repair_costs_staff_read ON public.repair_costs;
CREATE POLICY repair_costs_staff_read ON public.repair_costs FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS repair_costs_staff_write ON public.repair_costs;
CREATE POLICY repair_costs_staff_write ON public.repair_costs FOR INSERT TO authenticated WITH CHECK (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS repair_costs_staff_update ON public.repair_costs;
CREATE POLICY repair_costs_staff_update ON public.repair_costs FOR UPDATE TO authenticated USING (private.is_staff(auth.uid())) WITH CHECK (private.is_staff(auth.uid()));
DROP POLICY IF EXISTS repair_costs_staff_delete ON public.repair_costs;
CREATE POLICY repair_costs_staff_delete ON public.repair_costs FOR DELETE TO authenticated USING (private.is_staff(auth.uid()));

-- trade_in_devices
DROP POLICY IF EXISTS trade_in_devices_staff_read ON public.trade_in_devices;
CREATE POLICY trade_in_devices_staff_read ON public.trade_in_devices FOR SELECT TO authenticated USING (private.is_staff(auth.uid()));

-- user_roles
DROP POLICY IF EXISTS user_roles_admin_all ON public.user_roles;
CREATE POLICY user_roles_admin_all ON public.user_roles FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
DROP FUNCTION IF EXISTS public.is_staff(uuid);