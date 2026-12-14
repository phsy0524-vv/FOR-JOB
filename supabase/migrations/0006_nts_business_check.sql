-- 0006: 사업자등록번호 국세청 상태조회 연동 (실제 계속사업자만 기업 회원 가입 허용)
-- 0005까지 실행한 뒤 SQL Editor에서 실행합니다. 여러 번 실행해도 안전합니다.
--
-- 사전 준비 (한 번만, 사용자가 직접):
--   1) 공공데이터포털(data.go.kr)에서 "국세청_사업자등록정보 진위확인 및 상태조회 서비스" 활용신청
--   2) 발급된 일반 인증키(Decoding)를 Supabase Vault에 저장 (키 값은 저장소·채팅에 남기지 않습니다)
--        select vault.create_secret('여기에_인증키', 'nts_service_key');
--      키를 바꿀 때:
--        select vault.update_secret((select id from vault.secrets where name = 'nts_service_key'), '새_인증키');
--
-- 동작:
--   - public.check_business_number(번호): 가입 화면에서 미리 조회 (로그인 전에도 호출 가능)
--   - 가입 트리거(handle_new_user): 기업 회원이면 다시 조회해서 계속사업자가 아니면 가입 자체를 거부
--     → 화면을 거치지 않고 API로 직접 가입해도 우회할 수 없습니다.
--   - 국세청 조회가 실패(키 미설정, 네트워크 오류 등)하면 가입을 막고 잠시 후 다시 시도하도록 안내합니다.
--   - 통과하면 company_verifications.status = 'verified'

create extension if not exists http with schema extensions;

-- ───────────── 국세청 상태조회 (내부용) ─────────────
-- 결과: {"result": "active" | "suspended" | "closed" | "not_found" | "invalid_format" | "error", "detail": "..."}
create or replace function public.nts_business_status(p_business_number text)
returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_bn text := regexp_replace(coalesce(p_business_number, ''), '\D', '', 'g');
  v_key text;
  v_res extensions.http_response;
  v_body jsonb;
  v_item jsonb;
  v_code text;
begin
  if not public.is_valid_business_number(v_bn) then
    return jsonb_build_object('result', 'invalid_format');
  end if;

  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'nts_service_key' limit 1;
  if v_key is null or v_key = '' then
    return jsonb_build_object('result', 'error', 'detail', 'service key missing');
  end if;

  begin
    v_res := extensions.http_post(
      'https://api.odcloud.kr/api/nts-businessman/v1/status?returnType=JSON&serviceKey=' || extensions.urlencode(v_key),
      jsonb_build_object('b_no', jsonb_build_array(v_bn))::text,
      'application/json'
    );
  exception when others then
    return jsonb_build_object('result', 'error', 'detail', left(sqlerrm, 200));
  end;

  if v_res.status <> 200 then
    return jsonb_build_object('result', 'error', 'detail', 'http ' || v_res.status);
  end if;

  begin
    v_body := v_res.content::jsonb;
  exception when others then
    return jsonb_build_object('result', 'error', 'detail', 'invalid response');
  end;

  if coalesce(v_body ->> 'status_code', '') <> 'OK' then
    return jsonb_build_object('result', 'error', 'detail', coalesce(v_body ->> 'status_code', 'no status_code'));
  end if;

  v_item := v_body -> 'data' -> 0;
  v_code := coalesce(v_item ->> 'b_stt_cd', '');
  return jsonb_build_object(
    'result', case v_code
      when '01' then 'active'
      when '02' then 'suspended'
      when '03' then 'closed'
      else 'not_found'
    end,
    'detail', coalesce(nullif(v_item ->> 'b_stt', ''), v_item ->> 'tax_type', '')
  );
end;
$$;
revoke execute on function public.nts_business_status(text) from public, anon, authenticated;

-- ───────────── 가입 화면용 미리 조회 ─────────────
-- 국세청 응답 원문이나 오류 내용은 내보내지 않고 결과 코드만 돌려줍니다.
create or replace function public.check_business_number(p_business_number text)
returns text
language plpgsql volatile security definer set search_path = public
as $$
begin
  return public.nts_business_status(p_business_number) ->> 'result';
end;
$$;
revoke execute on function public.check_business_number(text) from public;
grant execute on function public.check_business_number(text) to anon, authenticated;

-- ───────────── 가입 트리거 교체: 기업은 계속사업자만 ─────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text := coalesce(meta ->> 'role', 'student');
  v_name text := left(coalesce(nullif(trim(meta ->> 'display_name'), ''), split_part(new.email, '@', 1)), 40);
  v_bn text := nullif(regexp_replace(coalesce(meta ->> 'business_number', ''), '\D', '', 'g'), '');
  v_nts text;
begin
  if v_role not in ('student', 'company') then
    v_role := 'student';
  end if;

  if v_role = 'company' then
    v_nts := public.nts_business_status(v_bn) ->> 'result';
    if v_nts is distinct from 'active' then
      -- 오류 메시지 앞부분(BUSINESS_)으로 화면에서 원인을 구분합니다.
      raise exception 'BUSINESS_%', upper(coalesce(v_nts, 'error')) using errcode = 'P0001';
    end if;
  end if;

  insert into public.users (id, role, display_name, email, terms_agreed_at, privacy_agreed_at, marketing_opt_in)
  values (
    new.id::text, v_role, v_name, coalesce(new.email, ''),
    case when (meta ->> 'terms') = 'true' then now() end,
    case when (meta ->> 'privacy') = 'true' then now() end,
    coalesce((meta ->> 'marketing') = 'true', false)
  );

  if v_role = 'student' then
    insert into public.student_profiles (user_id, name) values (new.id::text, left(v_name, 20));
  else
    insert into public.company_profiles (user_id, company_name, manager_name)
    values (new.id::text, v_name, left(coalesce(trim(meta ->> 'manager_name'), ''), 20));
    insert into public.company_verifications (user_id, business_number, status)
    values (new.id::text, v_bn, 'verified');
  end if;
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
