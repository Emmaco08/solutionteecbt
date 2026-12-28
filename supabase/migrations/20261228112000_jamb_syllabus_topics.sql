-- Add missing official JAMB UTME syllabus topics for Mathematics and Physics
-- so questions in these areas do not get dumped into unrelated topics.
insert into public.topics (subject_id, name, sort)
select s.id, v.name, v.sort
from (
  values
    ('mth', 'Fractions, Decimals and Approximations', 2),
    ('mth', 'Ratio, Proportion and Rates', 7),
    ('mth', 'Polynomials and Algebraic Fractions', 12),
    ('mth', 'Binary Operations', 15),
    ('mth', 'Plane and Circle Geometry', 20),
    ('mth', 'Vectors', 25),
    ('phy', 'Waves and Wave Motion', 18)
) as v(code, name, sort)
join public.subjects s on s.code = v.code
where not exists (
  select 1 from public.topics t where t.subject_id = s.id and lower(t.name) = lower(v.name)
);
