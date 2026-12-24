<?php
declare(strict_types=1);

namespace Basic\Services;

final class Validator
{
    public static function string(mixed $value, string $default = '', int $max = 1000): string
    {
        if ($value === null) {
            return $default;
        }

        if (is_array($value) || is_object($value) || is_bool($value)) {
            throw new ValidationException('Valor de texto inválido.');
        }

        $string = trim((string) $value);
        if ($string === '') {
            return '';
        }

        if (mb_strlen($string, 'UTF-8') > $max) {
            throw new ValidationException("O texto excede o limite de {$max} caracteres.");
        }

        return $string;
    }

    public static function bool(mixed $value, bool $default = false): bool
    {
        if ($value === null) {
            return $default;
        }

        if (is_bool($value)) {
            return $value;
        }

        if (is_int($value) && ($value === 0 || $value === 1)) {
            return $value === 1;
        }

        if (is_string($value)) {
            $normalized = strtolower(trim($value));
            if (in_array($normalized, ['1', 'true', 'on', 'yes'], true)) {
                return true;
            }
            if (in_array($normalized, ['0', 'false', 'off', 'no'], true)) {
                return false;
            }
        }

        throw new ValidationException('Valor booleano inválido.');
    }

    public static function intRange(mixed $value, int $min, int $max, int $default): int
    {
        if ($value === null || $value === '') {
            return $default;
        }

        if (!is_numeric($value)) {
            throw new ValidationException('Valor numérico inválido.');
        }

        $number = (int) $value;
        if ($number < $min || $number > $max) {
            throw new ValidationException("O valor deve estar entre {$min} e {$max}.");
        }

        return $number;
    }

    public static function guildId(mixed $value): string
    {
        $id = self::scalar($value, 'ID de servidor inválido.');
        if (!preg_match('/^\d{5,32}$/', $id)) {
            throw new ValidationException('ID de servidor inválido.');
        }
        return $id;
    }

    public static function channelId(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $id = self::scalar($value, 'ID de canal inválido.');
        if (!preg_match('/^\d{5,32}$/', $id)) {
            throw new ValidationException('ID de canal inválido.');
        }

        return $id;
    }

    public static function roleIds(mixed $value, int $max = 25): array
    {
        if ($value === null) {
            return [];
        }

        if (!is_array($value)) {
            throw new ValidationException('Lista de cargos inválida.');
        }

        $ids = [];
        foreach ($value as $item) {
            if (!is_string($item) && !is_int($item)) {
                continue;
            }

            $id = trim((string) $item);
            if (!preg_match('/^\d{5,32}$/', $id)) {
                throw new ValidationException('ID de cargo inválido.');
            }

            if (!in_array($id, $ids, true)) {
                $ids[] = $id;
            }

            if (count($ids) >= $max) {
                break;
            }
        }

        return $ids;
    }

    public static function color(mixed $value, string $default = '#5865F2'): string
    {
        if ($value === null || $value === '') {
            return $default;
        }

        $color = self::scalar($value, 'Cor inválida. Use o formato #RRGGBB.');
        if (!preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
            throw new ValidationException('Cor inválida. Use o formato #RRGGBB.');
        }

        return strtoupper($color);
    }

    public static function stringArray(mixed $value, int $maxItems = 50, int $maxLength = 500): array
    {
        if ($value === null) {
            return [];
        }

        if (!is_array($value)) {
            throw new ValidationException('Lista de textos inválida.');
        }

        $items = [];
        foreach ($value as $item) {
            if (!is_string($item) && !is_numeric($item)) {
                continue;
            }

            $text = trim((string) $item);
            if ($text === '') {
                continue;
            }

            if (mb_strlen($text, 'UTF-8') > $maxLength) {
                throw new ValidationException("Cada item deve ter no máximo {$maxLength} caracteres.");
            }

            $items[] = $text;
            if (count($items) >= $maxItems) {
                break;
            }
        }

        return $items;
    }

    public static function url(mixed $value, int $max = 500): string
    {
        if ($value === null || $value === '') {
            return '';
        }

        $url = self::scalar($value, 'URL inválida. Use http ou https.');
        if ($url === '') {
            return '';
        }

        if (mb_strlen($url, 'UTF-8') > $max) {
            throw new ValidationException('URL muito longa.');
        }

        $scheme = strtolower((string) parse_url($url, PHP_URL_SCHEME));
        if (!in_array($scheme, ['http', 'https'], true) || filter_var($url, FILTER_VALIDATE_URL) === false) {
            throw new ValidationException('URL inválida. Use http ou https.');
        }

        return $url;
    }

    public static function imageOrTemplate(mixed $value, int $max = 500): string
    {
        if ($value === null || $value === '') {
            return '';
        }

        $string = self::scalar($value, 'Valor de imagem inválido.');
        if ($string === '') {
            return '';
        }

        if (str_contains($string, '{')) {
            if (mb_strlen($string, 'UTF-8') > $max) {
                throw new ValidationException('Valor de imagem muito longo.');
            }
            return $string;
        }

        return self::url($string, $max);
    }

    public static function embed(mixed $value): array
    {
        if (!is_array($value)) {
            throw new ValidationException('Embed inválido.');
        }

        $embed = [];

        $title = self::string($value['title'] ?? '', '', 256);
        if ($title !== '') {
            $embed['title'] = $title;
        }

        $description = self::string($value['description'] ?? '', '', 4096);
        if ($description !== '') {
            $embed['description'] = $description;
        }

        $color = self::color($value['color'] ?? null);
        $embed['color'] = $color;

        $image = self::url($value['image'] ?? '', 500);
        if ($image !== '') {
            $embed['image'] = $image;
        }

        $thumbnail = self::url($value['thumbnail'] ?? '', 500);
        if ($thumbnail !== '') {
            $embed['thumbnail'] = $thumbnail;
        }

        $footer = self::string($value['footer'] ?? '', '', 2048);
        if ($footer !== '') {
            $embed['footer'] = $footer;
        }

        $author = $value['author'] ?? null;
        if (is_array($author) && isset($author['name'])) {
            $authorName = self::string($author['name'], '', 256);
            if ($authorName !== '') {
                $embed['author'] = ['name' => $authorName];
                $authorIcon = self::url($author['iconUrl'] ?? '', 500);
                if ($authorIcon !== '') {
                    $embed['author']['iconUrl'] = $authorIcon;
                }
            }
        } elseif (is_string($author)) {
            $authorName = self::string($author, '', 256);
            if ($authorName !== '') {
                $embed['author'] = ['name' => $authorName];
            }
        }

        $fields = $value['fields'] ?? [];
        if (is_array($fields)) {
            $cleanFields = [];
            foreach (array_slice($fields, 0, 25) as $field) {
                if (!is_array($field)) {
                    continue;
                }

                $name = self::string($field['name'] ?? '', '', 256);
                $fieldValue = self::string($field['value'] ?? '', '', 1024);
                if ($name === '' || $fieldValue === '') {
                    continue;
                }

                $cleanFields[] = [
                    'name' => $name,
                    'value' => $fieldValue,
                    'inline' => self::bool($field['inline'] ?? false),
                ];
            }
            if ($cleanFields !== []) {
                $embed['fields'] = $cleanFields;
            }
        }

        if (!isset($embed['title']) && !isset($embed['description']) && !isset($embed['fields'])
            && !isset($embed['image']) && !isset($embed['author'])) {
            throw new ValidationException('O embed precisa ter ao menos título, descrição, campos, imagem ou autor.');
        }

        return $embed;
    }

    public static function jsonDecode(?string $json): array
    {
        if ($json === null || $json === '') {
            return [];
        }

        $decoded = json_decode($json, true);
        return is_array($decoded) ? $decoded : [];
    }

    private static function scalar(mixed $value, string $message): string
    {
        if (is_array($value) || is_object($value) || is_bool($value)) {
            throw new ValidationException($message);
        }

        return trim((string) $value);
    }
}
