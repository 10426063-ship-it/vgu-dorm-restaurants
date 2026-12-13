
// NOTE(Minh): Compile with gcc server.c -o server

// ========================================================
// NOTE(Minh): Dependencies
// ========================================================

// TODO(Minh): Replace these with our own implementation of syscalls.
// This is so that we can eventually be freestanding and independent.
// Also ensures that we don't depend on glibc.....

#include <stdio.h>
#include <sys/syscall.h>
#include <sys/socket.h>
#include <unistd.h>

// ========================================================
// NOTE(Minh): Interfaces
// ========================================================

static void LogInfo  (const char* Message);
static void LogWarn  (const char* Message);
static void LogError (const char* Message);

static void LogErrorAndExit(const char* Message);

// ========================================================
// NOTE(Minh): Main
// ========================================================

int main(int ArgCount, char* Args[])
{
    LogInfo("Hello, world!");

    return (0);
}

// ========================================================
// NOTE(Minh): Logging
// ========================================================

static void LogInfo(const char* Message)
{
    printf("[Info]:  %s\n", Message);
}

static void LogWarn(const char* Message)
{
    printf("[Warn]:  %s\n", Message);
}

static void LogError(const char* Message)
{
    printf("[Error]: %s\n", Message);
}

static void LogErrorAndExit(const char* Message)
{
    LogError(Message);

    syscall(SYS_exit_group, 1);
}


