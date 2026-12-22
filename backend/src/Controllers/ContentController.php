<?php
declare(strict_types=1);

namespace Basic\Controllers;

use Basic\Database\Database;
use Basic\Http\Response;
use Basic\Middleware\Auth;

final class ContentController
{
    public static function suggestions(string $id): never
    {
        Auth::requireGuild($id);

        $rows = Database::fetchAll(
            'SELECT * FROM suggestions WHERE guild_id = ? ORDER BY id DESC LIMIT 100',
            [$id],
        );

        $suggestions = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'content' => (string) $row['content'],
            'authorId' => (string) $row['author_id'],
            'status' => (string) $row['status'],
            'upvotes' => (int) $row['upvotes'],
            'downvotes' => (int) $row['downvotes'],
            'reviewedBy' => $row['reviewed_by'] !== null ? (string) $row['reviewed_by'] : null,
            'messageId' => $row['message_id'] !== null ? (string) $row['message_id'] : null,
            'createdAt' => self::toIso($row['created_at']),
        ], $rows);

        Response::json(['suggestions' => $suggestions]);
    }

    public static function polls(string $id): never
    {
        Auth::requireGuild($id);

        $polls = Database::fetchAll(
            'SELECT * FROM polls WHERE guild_id = ? ORDER BY id DESC LIMIT 50',
            [$id],
        );

        if ($polls === []) {
            Response::json(['polls' => []]);
        }

        $pollIds = array_map(static fn (array $poll): int => (int) $poll['id'], $polls);
        $placeholders = implode(', ', array_fill(0, count($pollIds), '?'));

        $options = Database::fetchAll(
            "SELECT * FROM poll_options WHERE poll_id IN ({$placeholders}) ORDER BY sort_order ASC, id ASC",
            $pollIds,
        );

        $counts = Database::fetchAll(
            "SELECT poll_id, option_id, COUNT(*) AS total
             FROM poll_votes WHERE poll_id IN ({$placeholders})
             GROUP BY poll_id, option_id",
            $pollIds,
        );

        $countMap = [];
        foreach ($counts as $count) {
            $countMap[(int) $count['poll_id']][(int) $count['option_id']] = (int) $count['total'];
        }

        $optionMap = [];
        foreach ($options as $option) {
            $optionMap[(int) $option['poll_id']][] = [
                'id' => (int) $option['id'],
                'label' => (string) $option['label'],
                'emoji' => $option['emoji'],
                'votes' => $countMap[(int) $option['poll_id']][(int) $option['id']] ?? 0,
            ];
        }

        $output = array_map(static function (array $poll) use ($optionMap): array {
            $pollOptions = $optionMap[(int) $poll['id']] ?? [];
            return [
                'id' => (int) $poll['id'],
                'question' => (string) $poll['question'],
                'authorId' => (string) $poll['author_id'],
                'messageId' => $poll['message_id'] !== null ? (string) $poll['message_id'] : null,
                'createdAt' => self::toIso($poll['created_at']),
                'options' => $pollOptions,
                'totalVotes' => array_sum(array_column($pollOptions, 'votes')),
            ];
        }, $polls);

        Response::json(['polls' => $output]);
    }

    public static function feedback(string $id): never
    {
        Auth::requireGuild($id);

        $rows = Database::fetchAll(
            'SELECT * FROM feedback WHERE guild_id = ? ORDER BY id DESC LIMIT 100',
            [$id],
        );

        $feedback = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'content' => (string) $row['content'],
            'authorId' => (string) $row['author_id'],
            'status' => (string) $row['status'],
            'resolvedBy' => $row['resolved_by'] !== null ? (string) $row['resolved_by'] : null,
            'createdAt' => self::toIso($row['created_at']),
        ], $rows);

        Response::json(['feedback' => $feedback]);
    }

    public static function logs(string $id): never
    {
        Auth::requireGuild($id);

        $rows = Database::fetchAll(
            'SELECT * FROM admin_logs WHERE guild_id = ? ORDER BY id DESC LIMIT 100',
            [$id],
        );

        $logs = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'userId' => (string) $row['user_id'],
            'username' => (string) $row['username'],
            'action' => (string) $row['action'],
            'details' => $row['details'],
            'createdAt' => self::toIso($row['created_at']),
        ], $rows);

        Response::json(['logs' => $logs]);
    }

    private static function toIso(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        $timestamp = strtotime($value);
        return $timestamp === false ? null : date('c', $timestamp);
    }
}
