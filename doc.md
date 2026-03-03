# Test your Zephyr scheduler knowledge

This a quiz containing questions regarding the behavior of the [ZephyrOS](https://www.zephyrproject.org/) scheduler.

All questions present a piece of code that defines two threads and a binary semaphore initialized with a 0 count.

One thread waits to take the sempahore and the other gives it.

Each thread has its own cooperative or preemptible [priority](https://docs.zephyrproject.org/latest/kernel/services/threads/index.html#thread-priorities).

Each thread calls "printf" to print one or two text lines. For every question you need to choose the answer that contains what is printed by the code.

After answering, you can choose to see an explanation on why the code behaves the way it does.

If desired, the code can be copy/pasted in a file, built in a Zephyr project and tested in qemu.
The code was tested with Zephyr v4.3.

The test makes the assumption that only a single CPU is used(CONFIG_SMP is disabled).

If you are rusty on the scheduler knowledge you should read the documentation [here](https://docs.zephyrproject.org/latest/kernel/services/scheduling/index.html) before starting the test.

## Question 1
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}

```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. Thread2 doesn't do any of these. The scheduler is invoked by the kernel after Thread2 finishes and now the scheduler executes Thread1. Both threads have the same cooperative priority but the priorities don't matter in this case.

## Question 2
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -2
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. Thread2 doesn't do any of these. The scheduler is invoked by the kernel after Thread2 finishes and now the scheduler executes Thread1. Thread1 has a higher priority than Thread2 but the priorities doen't matter in this case.

## Question 3
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -2

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. Thread2 doesn't do any of these. The scheduler is invoked by the kernel after Thread2 finishes and now the scheduler executes Thread1. Thread1 has a lower priority than Thread2 but the priorities doen't matter in this case.

## Question 4
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_yield();
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_yield() which invokes the scheduler to run a thread with a higher or equal priority. Since Thread1 is now ready and has an equal priority to that of Thread2, Thread1 will fully execute before returning execution to Thread2.

## Question 5
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -2
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_yield();
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_yield() which invokes the scheduler to run a thread with a higher or equal priority. Since Thread1 is now ready and has a higher priority than that of Thread2, Thread1 will fully execute before returning execution to Thread2.

## Question 6
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -2

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_yield();
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_yield() which invokes the scheduler to run a thread with a higher or equal priority. Even though Thread1 is ready to execute, it has a lower priority than that of Thread2, thus the scheduler will run it only after Thread2 finishes execution.

## Question 7
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_sleep(K_MSEC(1));
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_sleep() which invokes the scheduler, that will run a ready thread. Since Thread1 was made ready it will be run by the scheduler before returning
execution to Thread2. Both threads have the same cooperative priority but the priorities don't matter in this case.

## Question 8
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -2
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_sleep(K_MSEC(1));
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_sleep() which invokes the scheduler, that will run a ready thread. Since Thread1 was made ready it will be run by the scheduler before returning
execution to Thread2. Thread1 has a higher priority than Thread2 but the priorities don't matter in this case.

## Question 9
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -2

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_sleep(K_MSEC(1));
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_sleep() which invokes the scheduler, that will run a ready thread. Since Thread1 was made ready it will be run by the scheduler before returning
execution to Thread2. Thread1 has a lower priority than Thread2 but the priorities don't matter in this case.

## Question 10
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -1
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THOSE\n");
	k_yield();
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_yield();
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THOSE
THIS
THAT
```

#### Answer B
```
THOSE
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_yield() which invokes the scheduler to run a thread with a higher or equal priority. Since Thread1 is now ready and has an equal priority to that of Thread2, Thread1 will start running. Thread1 also calls k_yield(), which invokes the scheduler and returns the execution to Thread2 where it left when it called k_yield(). After Thread2 finishes its execution the scheduler will run Thread1 from where it left when it called k_yield().

## Question 11
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO -2
#define THREAD2_PRIO -1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THOSE\n");
	k_yield();
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	k_yield();
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THOSE
THIS
THAT
```

#### Answer B
```
THOSE
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is a cooperative thread, the scheduler is not allowed to switch to a different thread. Cooperative threads can allow the scheduler to run other threads only at their explicit requests, by sleeping or yielding. After giving the semaphore, Thread2 calls k_yield() which invokes the scheduler to run a thread with a higher or equal priority. Since Thread1 is now ready and has a priority greater than Thread2, Thread1 will start running. Thread1 also calls k_yield(), which invokes the scheduler but there will be no thread available to run, since Thread2 has a lower priority than Thread1. After Thread1 finishes its execution the scheduler will run Thread2 from where it left when it called k_yield().

## Question 12
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO 0
#define THREAD2_PRIO 0

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is preemptible, the scheduler can now switch to a thread with a higher priority. Since both threads have the same priority there will be no thread switch. After Thread2 will finish, the scheduler will execute Thread1.

## Question 13
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO 0
#define THREAD2_PRIO 1

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
B

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is preemptible, the scheduler can now switch to a thread with a higher priority. Since Thread1 has a higher priority than Thread2, the scheduler will execute Thread1. After Thread1 finishes, the execution of Thread2 will continue from where it left after calling k_sem_give().

## Question 14
What does this code print when it runs?
```
#include <stdio.h>

#include <zephyr/kernel.h>

#define THREAD1_PRIO 1
#define THREAD2_PRIO 0

K_SEM_DEFINE(the_semaphore, 0, 1);

void thread1_func(int unused1, int unused2, int unused3)
{
	k_sem_take(&the_semaphore, K_FOREVER);
	printf("THAT\n");
}
K_KERNEL_THREAD_DEFINE(thread1, 1024, thread1_func, NULL, NULL, NULL, THREAD1_PRIO, 0, 0);

void thread2_func(int unused1, int unused2, int unused3)
{
	k_sem_give(&the_semaphore);
	printf("THIS\n");
}
K_KERNEL_THREAD_DEFINE(thread2, 1024, thread2_func, NULL, NULL, NULL, THREAD2_PRIO, 0, 0);

int main(void)
{
	return 0;
}
```

### Answers

#### Answer A
```
THIS
THAT
```

#### Answer B
```
THAT
THIS
```

### Correct answer
A

### Explanation
Thread 1 waits to take a semaphore with an initial count of 0. Thread2 will give(increment) that semaphore, which will make Thread1 ready. Giving the semaphore is a reschedule point so the scheduler evaluates if it should run a different thread. Since Thread2 is preemptible, the scheduler can now switch to a thread with a higher priority. Since Thread1 has a lower priority than Thread2, there will be no thread switch at the schedule point. After Thread2 will finish, the scheduler will execute Thread1.