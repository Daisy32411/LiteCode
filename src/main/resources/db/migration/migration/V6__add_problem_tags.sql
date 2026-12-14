-- Связывает задачи каталога с их темами.
CREATE TABLE problem_tags (
                              problem_id BIGINT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
                              tag VARCHAR(40) NOT NULL,
                              PRIMARY KEY (problem_id, tag)
);

INSERT INTO problem_tags (problem_id, tag)
SELECT p.id, unnest(seed.tags)
FROM (VALUES
          (1,  ARRAY['arrays', 'hash-map']),
          (2,  ARRAY['strings', 'stack']),
          (3,  ARRAY['arrays', 'hash-map']),
          (4,  ARRAY['strings', 'hash-map']),
          (5,  ARRAY['strings', 'two-pointers']),
          (6,  ARRAY['arrays', 'binary-search']),
          (7,  ARRAY['arrays', 'two-pointers']),
          (8,  ARRAY['arrays', 'two-pointers']),
          (9,  ARRAY['arrays', 'greedy']),
          (10, ARRAY['arrays', 'math']),
          (11, ARRAY['strings']),
          (12, ARRAY['dynamic-programming']),
          (13, ARRAY['strings', 'sliding-window', 'hash-map']),
          (14, ARRAY['arrays', 'sorting', 'two-pointers']),
          (15, ARRAY['arrays', 'sorting']),
          (16, ARRAY['arrays', 'prefix-suffix']),
          (17, ARRAY['arrays', 'dynamic-programming']),
          (18, ARRAY['arrays', 'hash-map', 'sorting', 'heap']),
          (19, ARRAY['strings', 'hash-map', 'sorting']),
          (20, ARRAY['arrays', 'stack']),
          (21, ARRAY['graphs', 'matrix']),
          (22, ARRAY['matrix', 'dynamic-programming']),
          (23, ARRAY['dynamic-programming']),
          (24, ARRAY['graphs', 'topological-sort']),
          (25, ARRAY['arrays', 'binary-search', 'dynamic-programming']),
          (26, ARRAY['strings', 'sliding-window', 'hash-map']),
          (27, ARRAY['arrays', 'two-pointers', 'stack']),
          (28, ARRAY['arrays', 'binary-search']),
          (29, ARRAY['arrays', 'stack']),
          (30, ARRAY['strings', 'dynamic-programming'])
     ) AS seed(problem_id, tags)
         JOIN problems p ON p.id = seed.problem_id;