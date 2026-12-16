
// NOTE(Minh): Compile with gcc server.c -o server

// ========================================================
// NOTE(Minh): Dependencies
// ========================================================

// TODO(Minh): Replace these with our own implementation of syscalls.
// This is so that we can eventually be freestanding and independent.
// Also ensures that we don't depend on glibc.....

#include <stdio.h>
#include <string.h>
#include <sys/syscall.h>
#include <sys/mman.h>
#include <sys/socket.h>
#include <sys/sendfile.h>
#include <sys/stat.h>
#include <unistd.h>
#include <netinet/in.h>
#include <fcntl.h>

// ========================================================
// NOTE(Minh): Types and defines
// ========================================================

typedef signed char s8;
typedef signed short s16;
typedef signed int s32;
typedef signed long long s64;

typedef unsigned char u8;
typedef unsigned short u16;
typedef unsigned int u32;
typedef unsigned long long u64;

typedef s64 ssize;
typedef u64 usize;

// NOTE(Minh): Booleans
typedef u8 b8;
typedef u32 b32;

#define true (1)
#define false (0)

#define Minimum(A, B) ((A) < (B) ? (A) : (B))
#define Maximum(A, B) ((A) > (B) ? (A) : (B))

// ========================================================
// NOTE(Minh): Strings
// ========================================================

typedef struct
{
    char* Data;
    usize Size;
} string_utf8;

#define StrLit(LiteralUTF8) (string_utf8){(char*)(LiteralUTF8), sizeof(LiteralUTF8) - 1}
#define StrData(Data, Size) (string_utf8){(char*)(Data), Size}

static string_utf8 CString(const char* Data)
{
    string_utf8 Result = StrData(Data, 0);

    if (Data)
    {
        while (Data[Result.Size] != '\0')
            Result.Size++;
    }

    return (Result);
}

static string_utf8 ViewString(string_utf8 Source, usize From, usize To)
{
    From = Minimum(From, Source.Size);
    To   = Minimum(To, Source.Size);
    To   = Maximum(From, To);

    string_utf8 Result = StrData(
        Source.Data + From,
        To - From
    );

    return (Result);
}

static b32 StringStartsWith(string_utf8 String, string_utf8 Match)
{
    b32 Result = (String.Size >= Match.Size);

    if (Result)
    {
        for (usize Index = 0; Index < Match.Size; Index++)
        {
            if (String.Data[Index] != Match.Data[Index])
            {
                Result = false;
                break;
            }
        }
    }

    return (Result);
}

static b32 StringEndsWith(string_utf8 String, string_utf8 Match)
{
    b32 Result = (String.Size >= Match.Size);

    if (Result)
    {
        for (usize Index = 0; Index < Match.Size; Index++)
        {
            usize Reversed0 = String.Size - Index - 1;
            usize Reversed1 = Match.Size - Index - 1;

            if (String.Data[Reversed0] != Match.Data[Reversed1])
            {
                Result = false;
                break;
            }
        }
    }

    return (Result);
}

static b32 StringIsEqual(string_utf8 StringA, string_utf8 StringB)
{
    b32 Result = (StringA.Size == StringB.Size);

    if (Result)
    {
        for (usize Index = 0; Index < StringA.Size; Index++)
        {
            if (StringA.Data[Index] != StringB.Data[Index])
            {
                Result = false;
                break;
            }
        }
    }

    return (Result);

}

static string_utf8 ExtractFileName(string_utf8 FilePath)
{
    usize OnePastLastSlash = 0;

    for (usize Index = 0; Index < FilePath.Size; Index++)
    {
        if (FilePath.Data[Index] == '/')
            OnePastLastSlash = Index + 1;
    }

    string_utf8 Result = ViewString(FilePath, OnePastLastSlash, FilePath.Size);

    return (Result);
}

// ========================================================
// NOTE(Minh): HTTP Request Interface
// ========================================================

typedef enum
{
    HTTP_REQUEST_KIND_NIL = 0,
    HTTP_REQUEST_KIND_GET,
} http_request_kind;

typedef struct
{
    http_request_kind Kind;

    string_utf8 VersionOfHTTP; // NOTE(Minh): Expected to be "HTTP/1.1"
    string_utf8 Path;
} http_request;

static http_request ParseRequestHTTP(string_utf8 RequestString);

// ========================================================
// NOTE(Minh): HTTP Response Interface
// ========================================================

static b32 SendGetResponseFileHTTP(s32 AcceptedSocketFD, const char* FilePath);
static void Send404HTTP(s32 AcceptedSocketFD);

// ========================================================
// NOTE(Minh): Logging Interface
// ========================================================

static void LogInfo  (const char* Message);
static void LogWarn  (const char* Message);
static void LogError (const char* Message);

static void LogInfoRequest(http_request Request);
static void LogErrorAndExit(const char* Message);

// ========================================================
// NOTE(Minh): Main
// ========================================================

static void ChildServerThread(s32 AcceptedSocketFD)
{
    char ReceiveBuffer[8192] = {0};

    for (;;)
    {
        ssize RecvResult = recv(
            AcceptedSocketFD,
            ReceiveBuffer,
            sizeof(ReceiveBuffer),
            0
        );

        if (RecvResult < 0)
            LogInfo("Failed to read bytes from the accepted connection.");

        usize BytesReceived = (usize)(RecvResult);

        // TODO(Minh): Parse 'Connection:' field in HTTP request
        // to see if we should close this socket or keep it alive
        // for future requests...

        http_request Request = ParseRequestHTTP(StrData(
            ReceiveBuffer, BytesReceived
        ));

        LogInfoRequest(Request);

        b32 ResponseSent = false;

        if (Request.Kind == HTTP_REQUEST_KIND_GET)
        {
            // TODO(Minh): Hardcoding every single path and filename here is pretty stupid,
            // but it works for now! :)

            if (StringIsEqual(Request.Path, StrLit("/")))
            {
                ResponseSent = SendGetResponseFileHTTP(AcceptedSocketFD, "./index.html");
            }
            else if (StringIsEqual(Request.Path, StrLit("/main.js")))
            {
                ResponseSent = SendGetResponseFileHTTP(AcceptedSocketFD, "./main.js");
            }
            else if (StringIsEqual(Request.Path, StrLit("/style.css")))
            {
                ResponseSent = SendGetResponseFileHTTP(AcceptedSocketFD, "./style.css");
            }
            else if (StringStartsWith(Request.Path, StrLit("/res/")))
            {
                string_utf8 Path = StrLit("./res/");
                string_utf8 InsideRes = ViewString(Request.Path, 5, Request.Path.Size);

                char FullPath[512] = {0};

                if (Path.Size + InsideRes.Size + 1 <= sizeof(FullPath))
                {
                    memcpy(FullPath, Path.Data, Path.Size);
                    memcpy(FullPath + Path.Size, InsideRes.Data, InsideRes.Size);
                    FullPath[Path.Size + InsideRes.Size] = '\0';
                }

                ResponseSent = SendGetResponseFileHTTP(AcceptedSocketFD, FullPath);
            }
        }

        if (!ResponseSent)
        {
            Send404HTTP(AcceptedSocketFD);
        }
    }
}

int main(int ArgCount, char* Args[])
{
    s32 SocketFD = socket(AF_INET, SOCK_STREAM, 0);

    if (SocketFD < 0)
        LogErrorAndExit("Failed to create a socket.");

    LogInfo("Created socket successfully.");

    s32 OptionValue = 1;
    s32 SetSockOptResult = setsockopt(SocketFD, SOL_SOCKET, SO_REUSEADDR, &OptionValue, sizeof(OptionValue));

    if (SetSockOptResult != 0)
        LogErrorAndExit("Failed to set socket option SO_REUSEADDR.");

    // NOTE(Minh): Setup SocketAddress so that server is bound to
    // 127.0.0.1:8080 (localhost:8080).

    // NOTE(Minh): IP Address and their hex equivalent in little-endian
    //      127.0.0.1 = 0x7f000001 (little-endian)

    struct sockaddr_in SocketAddress =
    {
        .sin_family = AF_INET,
        .sin_port   = htons(8080),
        .sin_addr   = {.s_addr = ntohl(0x7f000001)},
    };

    s32 BindResult = bind(SocketFD, (struct sockaddr*)&SocketAddress, sizeof(SocketAddress));

    if (BindResult != 0)
        LogErrorAndExit("Failed to bind socket to server address.");

    LogInfo("Socket bound to 127.0.0.1:8080 (localhost:8080).");

    s32 Backlog = 10; 
    s32 ListenResult = listen(SocketFD, Backlog);

    if (ListenResult != 0)
        LogErrorAndExit("listen() failed on socket.");

    LogInfo("Marked socket as a passive socket using listen()");
    LogInfo("Accepting connection...");

    static char PeerSocketAddressBytes[256] = {0};
    socklen_t PeerSocketAddressSize = 0;

    for (;;)
    {
        s32 AcceptedSocketFD = accept(
            SocketFD,
            (struct sockaddr*)PeerSocketAddressBytes,
            &PeerSocketAddressSize
        );

        if (AcceptedSocketFD < 0)
        {
            LogErrorAndExit("Failed to accept a connection.");
        }
        else
        {
            LogInfo("Accepted Connection.");

            pid_t PID = fork();
            if (PID == 0)
                ChildServerThread(AcceptedSocketFD);

            printf("[\033[32mInfo\033[0m]:  Forked PID=%u\n", PID);
        }
    }

    close(SocketFD);

    LogInfo("Server shutdown.");

    return (0);
}

// ========================================================
// NOTE(Minh): HTTP Request
// ========================================================

typedef struct
{
    string_utf8 String;
    usize At;
} http_parser;

static string_utf8 ConsumeTokenHTTP(http_parser* Parser)
{
    string_utf8 String = Parser->String;

    usize From = Parser->At;

    // NOTE(Minh): Skip whitespace

    while (From < String.Size)
    {
        char Character = String.Data[From];

        b32 IsWhitespace =
            (Character == ' ') ||
            (Character == '\r') ||
            (Character == '\t') ||
            (Character == '\n');

        if (!IsWhitespace)
            break;

        From++;
    }

    // NOTE(Minh): Parse until we hit whitespace or EOF

    usize To = From;

    while (To < String.Size)
    {
        char Character = String.Data[To];

        b32 IsWhitespace =
            (Character == ' ') ||
            (Character == '\r') ||
            (Character == '\t') ||
            (Character == '\n');

        if (IsWhitespace)
            break;

        To++;
    }

    // NOTE(Minh): Update parser position

    Parser->At = To;

    // NOTE(Minh): Use [From, To) range to form a token string

    string_utf8 Result = ViewString(String, From, To);

    return (Result);
}

static http_request ParseRequestHTTP(string_utf8 RequestString)
{
    http_request_kind Kind = HTTP_REQUEST_KIND_NIL;
    string_utf8 VersionOfHTTP = {0};
    string_utf8 Path = {0};

    http_parser Parser =
    {
        .String = RequestString,
        .At = 0,
    };

    b32 Okay = (RequestString.Size > 0);

    if (Okay)
    {
        string_utf8 Token = ConsumeTokenHTTP(&Parser);

        if (StringIsEqual(Token, StrLit("GET")))
            Kind = HTTP_REQUEST_KIND_GET;

        Okay = (Kind != HTTP_REQUEST_KIND_NIL);
    }

    if (Kind == HTTP_REQUEST_KIND_GET)
    {
        Path = ConsumeTokenHTTP(&Parser);
        VersionOfHTTP = ConsumeTokenHTTP(&Parser);
    }

    http_request Result = {0};

    if (Okay)
    {
        Result.Kind = Kind;
        Result.Path = Path;
        Result.VersionOfHTTP = VersionOfHTTP;
    }

    return (Result);
}

// ========================================================
// NOTE(Minh): HTTP Response Interface
// ========================================================

// TODO(Minh): Reading a file from disk every time we respond to a GET request
// is really, really stupid. Instead, a system that caches regularly requested files 
// in memory is better...

static b32 SendGetResponseFileHTTP(s32 AcceptedSocketFD, const char* FilePath)
{
    char SendHeader[4096] = {0};
    usize SendHeaderSize = 0;

    struct stat StatBuffer = {0};
    s32 FileDescriptor = open(FilePath, O_RDONLY);

    if (FileDescriptor < 0)
    {
        close(FileDescriptor);
        return (false);
    }

    s32 StatResult = fstat(FileDescriptor, &StatBuffer);

    if (StatResult != 0)
    {
        close(FileDescriptor);
        return (false);
    }

    s32 TotalSize = StatBuffer.st_size;
    s32 BlockSize = StatBuffer.st_blksize;

    {
        char Header[] =
            "HTTP/1.1 200 OK\r\n"
            "Content-Type: ";

        if (SendHeaderSize + sizeof(Header) - 1 <= sizeof(SendHeader))
        {
            memcpy(SendHeader + SendHeaderSize, Header, sizeof(Header) - 1);
            SendHeaderSize += sizeof(Header) - 1;
        }

        // TODO(Minh): Not the best way but it works alright...

        string_utf8 ContentType = StrLit("");
        string_utf8 Path = CString(FilePath);

        if (StringEndsWith(Path, StrLit(".html")))
            ContentType = StrLit("text/html");
        else if (StringEndsWith(Path, StrLit(".css")))
            ContentType = StrLit("text/css");
        else if (StringEndsWith(Path, StrLit(".js")))
            ContentType = StrLit("text/javascript");
        else if (StringEndsWith(Path, StrLit(".svg")))
            ContentType = StrLit("image/svg+xml");
        else if (StringEndsWith(Path, StrLit(".jpg")))
            ContentType = StrLit("image/jpeg");
        else if (StringEndsWith(Path, StrLit(".png")))
            ContentType = StrLit("image/png");
        else if (StringEndsWith(Path, StrLit(".webp")))
            ContentType = StrLit("image/webp");
        else if (StringEndsWith(Path, StrLit(".avif")))
            ContentType = StrLit("image/avif");
        else if (StringEndsWith(Path, StrLit(".gif")))
            ContentType = StrLit("image/gif");

        // TODO(Minh): Don't send the response if something bad happened...

        if (ContentType.Size == 0)
            LogError("Unknown content type");

        if (SendHeaderSize + ContentType.Size + 2 <= sizeof(SendHeader))
        {
            memcpy(SendHeader + SendHeaderSize, ContentType.Data, ContentType.Size);
            SendHeaderSize += ContentType.Size;

            SendHeader[SendHeaderSize++] = '\r';
            SendHeader[SendHeaderSize++] = '\n';
        }

        // NOTE(Minh): Sending Content-Length is pretty important since we have
        // .svg images, which are large enough to be sent in pieces so browser
        // needs to know size of file beforehand.

        // NOTE(Minh): Apparently, after 2 hours of debugging, I figured out that
        // I need to send Content-Length... great! :)

        SendHeaderSize += snprintf(SendHeader + SendHeaderSize, sizeof(SendHeader) - SendHeaderSize, "Content-Length: %i\r\n", TotalSize);

        if (SendHeaderSize + 2 <= sizeof(SendHeader))
        {
            SendHeader[SendHeaderSize++] = '\r';
            SendHeader[SendHeaderSize++] = '\n';
        }

        write(AcceptedSocketFD, SendHeader, SendHeaderSize);
    }

    while (TotalSize > 0)
    {
        if (TotalSize < BlockSize)
            sendfile(AcceptedSocketFD, FileDescriptor, 0, TotalSize);
        else
            sendfile(AcceptedSocketFD, FileDescriptor, 0, BlockSize);

        TotalSize -= BlockSize;
    }

    close(FileDescriptor);

    return (true);
}

static void Send404HTTP(s32 AcceptedSocketFD)
{
    static char Response[] =
        "HTTP/1.1 404 Not Found\r\n\r\n";

    write(AcceptedSocketFD, Response, sizeof(Response) - 1);

    LogInfo("Sent 404.");
}

// ========================================================
// NOTE(Minh): Logging
// ========================================================

static void LogInfo(const char* Message)
{
    printf("[\033[32mInfo\033[0m]:  %s\n", Message);
}

static void LogWarn(const char* Message)
{
    printf("[\033[33mWarn\033[0m]:  %s\n", Message);
}

static void LogError(const char* Message)
{
    printf("[\033[31mError\033[0m]: %s\n", Message);
}

static void LogErrorAndExit(const char* Message)
{
    LogError(Message);
    syscall(SYS_exit_group, 1);
}

static void LogInfoRequest(http_request Request)
{

    switch (Request.Kind)
    {
        default:
        {
            LogWarn("Unknown/unhandled HTTP request.");
        } break;

        case HTTP_REQUEST_KIND_GET:
        {
            printf("[\033[32mInfo\033[0m]:  ");
            printf("GET Request Path='%.*s', Version='%.*s'",
                Request.Path.Size, Request.Path.Data,
                Request.VersionOfHTTP.Size, Request.VersionOfHTTP.Data
            );
            printf("\n");
        } break;
    }
}

