-- Запрещает регистрацию одинаковых username
-- независимо от регистра символов.
CREATE UNIQUE INDEX users_username_lower_key
    ON users (LOWER(username));