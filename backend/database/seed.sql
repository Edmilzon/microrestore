-- Opcional. Crea una muestra sintética de franjas verticales en escala de grises.
-- La primera secuencia hexadecimal equivale a 0.25 y la segunda a 0.75 en Float64 LE.
INSERT INTO images (id, name, source, pixels)
VALUES (
    'd40180ae-95c7-4292-8f17-45f5a3f2a483',
    'Franjas sintéticas',
    'synthetic',
    decode(
        repeat(repeat('000000000000d03f', 8) || repeat('000000000000e83f', 8), 4096),
        'hex'
    )
)
ON CONFLICT (id) DO NOTHING;
