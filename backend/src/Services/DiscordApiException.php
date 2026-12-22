<?php
declare(strict_types=1);

namespace Basic\Services;

final class DiscordApiException extends \RuntimeException
{
    public function __construct(
        string $message,
        private readonly int $discordStatus = 0,
        private readonly array $payload = [],
    ) {
        parent::__construct($message);
    }

    public function discordStatus(): int
    {
        return $this->discordStatus;
    }

    public function payload(): array
    {
        return $this->payload;
    }
}
