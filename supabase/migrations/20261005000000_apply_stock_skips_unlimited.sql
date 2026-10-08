-- Variants flagged "unlimited stock" must not be counted down when an order is paid.
-- Before this, a paid order decremented them too, so they eventually hit 0 and the shop showed "Out of stock".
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
    WHERE oi.order_id = _order_id
      AND oi.variant_id = v.id
      AND v.unlimited_stock IS NOT TRUE;
  UPDATE public.orders SET stock_applied = true WHERE id = _order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.apply_order_stock(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_order_stock(uuid) TO service_role;
