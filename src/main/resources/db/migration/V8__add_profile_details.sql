-- Дополнительная информация публичного профиля
ALTER TABLE users
    ADD COLUMN bio VARCHAR(500),
    ADD COLUMN city VARCHAR(100),
    ADD COLUMN github_username VARCHAR(39);