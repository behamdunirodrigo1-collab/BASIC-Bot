<?php
declare(strict_types=1);

namespace Basic\Services;

final class ActivationException extends \RuntimeException
{
    public function __construct(
        string $message,
        private readonly int $status = 400,
        private readonly string $errorCode = 'activation_error',
    ) {
        parent::__construct($message);
    }

    public function getStatus(): int
    {
        return $this->status;
    }

    public function getErrorCode(): string
    {
        return $this->errorCode;
    }
}
